import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status });
function normalizeZimbabwePhone(v: unknown): string {
  let value = String(v ?? "").trim().replace(/\D/g, "");
  if (!value) return "";
  if (value.startsWith("00")) value = value.slice(2);
  if (value.startsWith("263")) value = value.slice(3);
  else if (value.startsWith("0")) value = value.slice(1);
  if (!/^7\d{8}$/.test(value)) return "";
  return "+263" + value;
}
const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const menu = (body: string, rows: any[], title = "Your properties") => ({
  type: "list", header: "Choose Property", body, button: "Choose property",
  sections: [{ title, rows: rows.slice(0, 10) }]
});
async function providerByPhone(phone: string) {
  const q = await db.from("providers").select("id,business_name,phone_number,is_active,verified")
    .eq("is_active", true);
  if (q.error) throw q.error;
  return (q.data ?? []).find((p: any) => normalizeZimbabwePhone(p.phone_number) !== "" && normalizeZimbabwePhone(p.phone_number) === normalizeZimbabwePhone(phone)) ?? null;
}
async function properties(providerId: string) {
  let q = db.from("properties")
    .select("id,property_no,name,address,city,property_type,price_per_month,price_per_week,price_per_day,is_available,available_1h_rooms,available_2h_rooms,available_3h_rooms,available_4h_rooms,verified")
    .eq("provider_id", providerId).order("name").limit(50);
  const result = await q;
  if (result.error) throw result.error;
  return result.data ?? [];
}
async function canManageProperty(provider: any, propertyId: string): Promise<boolean> {
  if (provider?.verified !== true) return false;
  const result = await db.from("properties").select("id,verified").eq("id", propertyId).eq("provider_id", provider.id).maybeSingle();
  if (result.error) throw result.error;
  return result.data?.verified === true;
}
const viewOnlyReply = "This property is view-only until both your provider account and this property are verified. No changes have been made.";
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PROVIDER_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-jeff-provider-secret") !== secret) return json({ error: "unauthorized" }, 401);
  try {
    const body = await req.json();
    const phone = String(body?.phone_number ?? "");
    const command = String(body?.message ?? "").trim();
    if (!phone || !command) return json({ error: "phone_number and message are required" }, 400);
    const account = await providerByPhone(phone);
    if (!account) return json({ handled: false, error: "Provider not found or inactive" }, 404);
    const lower = command.toLowerCase();
    if (lower === "exit" || lower === "provider_exit_edit_session") {
      const cleared = await db.from("provider_property_edit_sessions").delete().eq("phone_digits", digits(phone));
      if (cleared.error) throw cleared.error;
      return json({ handled: true, reply: "Session exit, thanks for your time, bye👋" });
    }
    if (["menu_properties", "manage_properties", "provider_properties", "properties", "property management"].includes(lower)) {
      const rows = await properties(account.id);
      const accountVerified = account.verified === true;
      const bodyText = accountVerified
        ? "Verified properties can be managed. Properties awaiting verification are view-only."
        : "Your provider account is awaiting verification. You can view your properties, but cannot edit them or change availability.";
      return json({ handled: true, reply: rows.length
        ? bodyText
        : "There are no properties linked to your provider account yet.",
        interactive: rows.length ? menu(bodyText, rows.map((p: any) => ({
          id: "provider_property_" + p.id,
          title: String(p.name ?? p.property_no ?? "Property").slice(0, 24),
          description: p.verified === true && accountVerified ? "Verified • Manageable" : "Awaiting verification • View only"}))) : { type: "button", body: "Property management", buttons: [{ id: "provider_menu", title: "Provider Menu" }] } });
    }
    const historyMatch=lower.match(/^provider_history_([0-9a-f-]{36})$/i);
    if(historyMatch){
      const id=historyMatch[1];
      let pq=db.from("properties").select("id,name").eq("id",id).eq("provider_id",account.id);
      const prop=await pq.maybeSingle(); if(prop.error) throw prop.error;
      if(!prop.data) return json({handled:true,reply:"Property not found under your account."});
      const log=await db.from("provider_property_change_log").select("changed_by_role,changed_by_phone,action,old_values,new_values,changed_at").eq("property_id",id).eq("provider_id",account.id).order("changed_at",{ascending:false}).limit(10);
      if(log.error) throw log.error;
      const lines=(log.data??[]).map((x:any)=>"🕒 "+new Date(x.changed_at).toLocaleString("en-GB",{timeZone:"Africa/Harare"})+"\\n *"+x.action.replaceAll("_"," ")+"* • "+x.changed_by_role+"\\n📱 "+x.changed_by_phone+"\\nBefore: "+JSON.stringify(x.old_values)+"\\nAfter: "+JSON.stringify(x.new_values));
      return json({handled:true,interactive:{type:"button",title: "CHANGE HISTORY", body:prop.data.name +(lines.length?lines.join("\\n\\n────────────\\n\\n"):"\\nNo changes have been recorded for this property yet."),buttons:[{id:"provider_property_"+id,title:"Property Details"},{id:"provider_edit_"+id,title:"Edit Property"},{id:"menu_properties",title:"My Properties"}]}});
    }
    const editOpen = lower.match(/^provider_edit_([0-9a-f-]{36})$/i);
    if (editOpen) {
      const id = editOpen[1];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let pq = db.from("properties").select("id,name,property_no").eq("id", id).eq("provider_id", account.id);
      const pr = await pq.maybeSingle();
      if (pr.error) throw pr.error;
      if (!pr.data) return json({ handled: true, reply: "That property is not assigned to your account." });
      return json({handled:true,reply:"",
        interactive:{type:"list",header:"EDIT PROPERTY",body:"\n*"+String(pr.data.name+"* 🏡" ?? "PROPERTY").toLocaleUpperCase()+"\n_Choose a field to edit. You will review and confirm the details before they are saved._",button:"Choose field",sections:[
          {title:"Rooms Availability",rows:[{id:"provider_editsection_"+id+"_rooms",title:"Rooms available"}]},
          {title:"Rental Prices",rows:[{id:"provider_editsection_"+id+"_prices",title:"Rental Prices"}]},
          {title:"Other Settings",rows:[
            {id:"provider_editfield_"+id+"_amenities",title:"Amenities"},
            {id:"provider_editfield_"+id+"_description",title:"Description"}
          ]}
        ]}});
    }
    const sectionPick = lower.match(/^provider_editsection_([0-9a-f-]{36})_(rooms|prices)$/i);
    if (sectionPick) {
      const id=sectionPick[1], section=sectionPick[2];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let pq=db.from("properties").select("id,name").eq("id",id).eq("provider_id",account.id);
      const pr=await pq.maybeSingle(); if(pr.error) throw pr.error;
      if(!pr.data) return json({handled:true,reply:"That property is not verified"});
      const fieldSets:any={
        rooms:[["available_1h_rooms","1H/R available"],["available_2h_rooms","2H/R available"],["available_3h_rooms","3H/R available"],["available_4h_rooms","+3H/R available"]],
        prices:[["price_per_month","Monthly"],["price_per_week","Weekly"],["price_per_day","Daily"],["price_per_semester","Semester"]],
      };
      const titles:any={rooms:"Rooms Available",prices:"Rental Prices",location:"Location"};
      const rows=fieldSets[section].map(([f,t]:string[])=>({id:"provider_editfield_"+id+"_"+f,title:t}));
      return json({handled:true,interactive:{type:"list",header:titles[section],body:"Choose a field to update for "+pr.data.name+".",button:"Choose field",sections:[{title:titles[section],rows}]},followup_interactive:{type:"button",body:"Exit this session?",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
    }
    const dropdownField = lower.match(/^provider_editfield_([0-9a-f-]{36})_(property_type)$/i);
    if (dropdownField) {
      const id = dropdownField[1], field = dropdownField[2];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let pq = db.from("properties").select("id,name").eq("id",id).eq("provider_id",account.id);
      const pr = await pq.maybeSingle(); if (pr.error) throw pr.error;
      if (!pr.data) return json({handled:true,reply:"That property verified."});
      let options: string[] = [];
      if (["property_type"].includes(field)) {
        const oq = await db.from("property_dropdown_options").select("option_value").eq("field_name",field).eq("is_active",true).order("sort_order").limit(10);
        if (oq.error) throw oq.error;
        options = (oq.data ?? []).map((x:any)=>String(x.option_value));
      }
      return json({handled:true,reply:"Choose "+field.replaceAll("_"," ")+" for "+pr.data.name+".",interactive:{type:"list",header:"Choose "+field.replaceAll("_"," ").slice(0,20),body:"Select one option",button:"Choose option",sections:[{title:"Available options",rows:options.slice(0,10).map((v:string,i:number)=>({id:"provider_pickvalue_"+id+"_"+field+"_"+i,title:v.slice(0,24)}))}]} , followup_interactive:{type:"button",body:"Exit this session?",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}, metadata:{dropdown_values:options}});
    }
    const pickedValue = lower.match(/^provider_pickvalue_([0-9a-f-]{36})_(property_type)_([0-9]+)$/i);
    if (pickedValue) {
      const id=pickedValue[1], field=pickedValue[2], optionIndex=Number(pickedValue[3]);
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let pq=db.from("properties").select("id,name").eq("id",id).eq("provider_id",account.id);
      const pr=await pq.maybeSingle(); if(pr.error) throw pr.error;
      if(!pr.data) return json({handled:true,reply:"That property is not verified."});
      let options:string[]=[];
      if(["property_type"].includes(field)){
        const oq=await db.from("property_dropdown_options").select("option_value").eq("field_name",field).eq("is_active",true).order("sort_order").limit(10);
        if(oq.error) throw oq.error; options=(oq.data??[]).map((x:any)=>String(x.option_value));
      }
      const value=options[optionIndex]; if(value===undefined) return json({handled:true,reply:"That option is no longer available. Please open the field menu again."});
      const up=await db.from("provider_property_edit_sessions").upsert({phone_digits:digits(phone),provider_id:account.id,property_id:id,field_name:field,pending_value:value,updated_at:new Date().toISOString()},{onConflict:"phone_digits"});
      if(up.error) throw up.error;
      return json({handled:true,reply:"*REVIEW YOUR CHANGES*\n\nField: "+field.replaceAll("_"," ")+"\n\nNew value: "+value+"\n_Confirm this change?_\n--------------------------------",interactive:{type:"button",buttons:[{id:"provider_confirm_edit_"+id,title:"Confirm & Save"},{id:"provider_cancel_edit_"+id,title:"Cancel"},{id:"provider_property_"+id,title:"Property Details"}]}});
    }
    const fieldMatch = lower.match(/^provider_editfield_([0-9a-f-]{36})_([a-z0-9_]+)$/i);
    if (fieldMatch) {
      const id=fieldMatch[1], field=fieldMatch[2];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      const allowed=["address","description","property_type","total_rooms","available_rooms","available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms","price_per_month","price_per_week","price_per_day","price_per_semester","amenities","campus_name","distance_from_campus"];
      if (!allowed.includes(field)) return json({handled:true,reply:"That field cannot be edited here."});
      let pq=db.from("properties").select("id,name,provider_id").eq("id",id).eq("provider_id",account.id);
      const pr=await pq.maybeSingle(); if(pr.error) throw pr.error;
      if(!pr.data) return json({handled:true,reply:"That property is not assigned to your account."});
      const up=await db.from("provider_property_edit_sessions").upsert({phone_digits:digits(phone),provider_id:account.id,property_id:id,field_name:field,pending_value:null,updated_at:new Date().toISOString()},{onConflict:"phone_digits"});
      if(up.error) throw up.error;
      const numeric=["total_rooms","available_rooms","available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms","price_per_month","price_per_week","price_per_day","price_per_semester","distance_from_campus"].includes(field);
      const roomLabels:any={available_1h_rooms:"1H/R",available_2h_rooms:"2H/R",available_3h_rooms:"3H/R",available_4h_rooms:"+3H/R"};
      if(roomLabels[field]) return json({handled:true,reply:"*"+roomLabels[field]+" ROOMS AVAILABLE*\n\nHow many heads are available?\n\n________________________________________\n• _Send a non-negative number_\n- _No changes will be saved until you confirm the preview_",interactive:{type:"button",body:"",buttons:[{id:"provider_full_"+id+"_"+field,title:"Full"},{id:"provider_exit_edit_session",title:"Exit"}]}});
      const rentalPriceLabels:any={price_per_month:"Monthly",price_per_week:"Weekly",price_per_day:"Daily",price_per_semester:"Semester"};
      if(rentalPriceLabels[field]) {
        const period=String(rentalPriceLabels[field]);
        return json({handled:true,reply:"*"+period.toLocaleUpperCase()+" RENTAL PRICE*\n\nWhat is the new "+period+" Rental Price?\n\n━━━━━━━━━━━━━━━━━━\n• _Send a non-negative number_\n• _No changes will be saved until you confirm the preview_",
          interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
      }
      if(field==="amenities") return json({handled:true,reply:"*AMENITIES*\n\nAdd new key amenities\n\n━━━━━━━━━━━━━━━━━━\n- _Your new key amenity must be separated by a comma and must not be the same as existing key amenities_\n- _No changes will be saved until you confirm the preview_",interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
      if(field==="description") return json({handled:true,reply:"*DESCRIPTION*\n\nWhat's your new property description\n\n━━━━━━━━━━━━━━━━━━\n- _Description must not be longer that 80 characters_\n- _No changes will be saved until you confirm the preview_",interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
      const hint=numeric ? (["total_rooms","available_rooms"].includes(field)?"Send a whole number (0 or higher).":"Send a non-negative number.") : field==="gender_preference" ? "Send one of: any, male, female." : "Send the new value as a message.";
      return json({handled:true,reply:"Editing "+field.replaceAll("_"," ")+". "+hint+" No changes will be saved until you confirm the preview.",interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
    }
    const markFull = lower.match(/^provider_full_([0-9a-f-]{36})_(available_[1-4]h_rooms)$/i);
    if (markFull) {
      const id=markFull[1], field=markFull[2];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      const pq=await db.from("properties").select("id,name").eq("id",id).eq("provider_id",account.id).maybeSingle();
      if(pq.error) throw pq.error;
      if(!pq.data) return json({handled:true,reply:"That property is not assigned to your account."});
      const up=await db.from("provider_property_edit_sessions").upsert({phone_digits:digits(phone),provider_id:account.id,property_id:id,field_name:field,pending_value:0,updated_at:new Date().toISOString()},{onConflict:"phone_digits"});
      if(up.error) throw up.error;
      const roomLabels:any={available_1h_rooms:"1H/R",available_2h_rooms:"2H/R",available_3h_rooms:"3H/R",available_4h_rooms:"+3H/R"};
      return json({handled:true,reply:"*REVIEW YOUR CHANGES*\n\nField: "+roomLabels[field]+" rooms available\n\nNew value: 0\n_Status: FULL_\n\n_Confirm this change?_",interactive:{type:"button",body:"",buttons:[{id:"provider_confirm_edit_"+id,title:"Confirm & Save"},{id:"provider_cancel_edit_"+id,title:"Cancel"},{id:"provider_property_"+id,title:"Property Details"}]}});
    }
    const sessionQ=await db.from("provider_property_edit_sessions").select("*").eq("phone_digits",digits(phone)).maybeSingle();
    if(sessionQ.error) throw sessionQ.error;
    if(sessionQ.data && !lower.startsWith("provider_confirm_edit_") && !lower.startsWith("provider_cancel_edit_") && !lower.startsWith("provider_editfield_") && !lower.startsWith("provider_edit_") && !lower.startsWith("provider_property_")) {
      const session=sessionQ.data;
      if(session.provider_id!==account.id) return json({handled:true,reply:"That edit session is not authorised for this account."});
      if (!(await canManageProperty(account, session.property_id))) {
        await db.from("provider_property_edit_sessions").delete().eq("phone_digits",digits(phone));
        return json({handled:true,reply:viewOnlyReply});
      }
      const field=session.field_name;
      let value:any=command.trim();
      const roomCountFields=["available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms"];
      const roomLabels:any={available_1h_rooms:"1H/R",available_2h_rooms:"2H/R",available_3h_rooms:"3H/R",available_4h_rooms:"+3H/R"};
      const rentalPriceFields=["price_per_month","price_per_week","price_per_day","price_per_semester"];
      // Accept a plain number or a number prefixed with "$" for rental prices.
      // The currency symbol is input decoration only; the stored value remains numeric.
      if(rentalPriceFields.includes(field)) value=String(value).trim().replace(/^\$\s*/,"");
      const numeric=[...roomCountFields,"total_rooms","available_rooms",...rentalPriceFields,"distance_from_campus"].includes(field);
      if(numeric){ if(!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) return json({handled:true,reply:"Please send a valid non-negative number. No changes were made."}); value=Number(value); if(["total_rooms","available_rooms",...roomCountFields].includes(field) && !Number.isSafeInteger(value)) return json({handled:true,reply:"Room counts must be whole, non-negative numbers. No changes were made."});}
      if(roomCountFields.includes(field)){
        const totalField:any={available_1h_rooms:"total_1h_rooms",available_2h_rooms:"total_2h_rooms",available_3h_rooms:"total_3h_rooms",available_4h_rooms:"total_4h_rooms"}[field];
        const inv=await db.from("properties").select("total_1h_rooms,total_2h_rooms,total_3h_rooms,total_4h_rooms").eq("id",session.property_id).eq("provider_id",account.id).maybeSingle();
        if(inv.error) throw inv.error;
        if(!inv.data) return json({handled:true,reply:"Property not found. Nothing was saved."});
        const totalRooms=inv.data[totalField];
        if(totalRooms===null || totalRooms===undefined) return json({handled:true,reply:"The total number of "+roomLabels[field]+" rooms has not been configured for this property. Please configure the room-type inventory first. Nothing was saved."});
        const headsPerRoom:any={available_1h_rooms:1,available_2h_rooms:2,available_3h_rooms:3,available_4h_rooms:4};
        const maximum=Number(totalRooms)*headsPerRoom[field];
        if(value>maximum) return json({handled:true,reply:"The available heads cannot exceed the total capacity of "+roomLabels[field]+" rooms ("+String(maximum)+" heads from "+String(totalRooms)+" rooms × "+String(headsPerRoom[field])+" heads per room). Please send a number from 0 to "+String(maximum)+". Nothing was saved."});
      }
      if(field==="amenities"){
        const additions=value.split(",").map((v:string)=>v.trim()).filter(Boolean);
        if(!additions.length) return json({handled:true,reply:"Please enter at least one key amenity, separated by commas. No changes were made."});
        const currentAmenitiesQ=await db.from("properties").select("amenities").eq("id",session.property_id).eq("provider_id",account.id).maybeSingle();
        if(currentAmenitiesQ.error) throw currentAmenitiesQ.error;
        if(!currentAmenitiesQ.data) return json({handled:true,reply:"Property not found. Nothing was saved."});
        const rawExisting=currentAmenitiesQ.data.amenities;
        const existing:string[]=Array.isArray(rawExisting)?rawExisting.map((v:any)=>String(v).trim()).filter(Boolean):typeof rawExisting==="string"?rawExisting.split(",").map((v:string)=>v.trim()).filter(Boolean):[];
        const existingKeys=new Set(existing.map((v:string)=>v.toLocaleLowerCase()));
        const seenNew=new Set<string>();
        const duplicateExisting=additions.filter((v:string)=>existingKeys.has(v.toLocaleLowerCase()));
        const duplicateInput=additions.filter((v:string)=>{const key=v.toLocaleLowerCase();if(seenNew.has(key)) return true;seenNew.add(key);return false;});
        if(duplicateExisting.length) return json({handled:true,reply:"These key amenities already exist: "+[...new Set(duplicateExisting)].join(", ")+". Please send only new key amenities separated by commas. No changes were made.",interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
        if(duplicateInput.length) return json({handled:true,reply:"Please do not repeat the same key amenity in your message. Send each new amenity once, separated by commas. No changes were made."});
        value=[...existing,...additions];
      }
      if(field==="description" && value.length>80) return json({handled:true,reply:"Your property description must not be longer than 80 characters. Please send a shorter description. No changes were made.",interactive:{type:"button",body:"",buttons:[{id:"provider_exit_edit_session",title:"Exit"}]}});
      if(field==="gender_preference"){value=value.toLowerCase(); if(!["any","male","female"].includes(value)) return json({handled:true,reply:"Accommodation preference must be any, male, or female. No changes were made."});}
      if(typeof value==="string" && (!value.trim() || value.length>3000)) return json({handled:true,reply:"Please send a non-empty value of at most 3,000 characters."});
      const upd=await db.from("provider_property_edit_sessions").update({pending_value:value,updated_at:new Date().toISOString()}).eq("phone_digits",digits(phone));
      if(upd.error) throw upd.error;
      const label=field.replaceAll("_"," ");
      return json({handled:true,reply:"*REVIEW YOUR CHANGES*\n\nField: "+label+"\n\nNew value: "+(Array.isArray(value)?value.join(", "):String(value))+"\n_Confirm this change_\n--------------------------------",interactive:{type:"button",body:"",buttons:[{id:"provider_confirm_edit_"+session.property_id,title:"Confirm & Save"},{id:"provider_cancel_edit_"+session.property_id,title:"Cancel"},{id:"provider_property_"+session.property_id,title:"Property Details"}]}});
    }
    const propertyDetailsAction=lower.match(/^provider_property_([0-9a-f-]{36})$/i);
    if(propertyDetailsAction && sessionQ.data) {
      const cleared=await db.from("provider_property_edit_sessions").delete().eq("phone_digits",digits(phone));
      if(cleared.error) throw cleared.error;
    }
    const cancelEdit=lower.match(/^provider_cancel_edit_([0-9a-f-]{36})$/i);
    if(cancelEdit){const cleared=await db.from("provider_property_edit_sessions").delete().eq("phone_digits",digits(phone));if(cleared.error) throw cleared.error;return json({handled:true,reply:"Session exit, thanks for your time, bye👋"});}
    const confirmEdit=lower.match(/^provider_confirm_edit_([0-9a-f-]{36})$/i);
    if(confirmEdit){
      if (!(await canManageProperty(account, confirmEdit[1]))) return json({ handled: true, reply: viewOnlyReply });
      const session=sessionQ.data;
      if(!session || session.property_id!==confirmEdit[1] || session.pending_value===null || session.pending_value===undefined) return json({handled:true,reply:"No pending edit was found. Please start again from Edit Property."});
      if(session.provider_id!==account.id) return json({handled:true,reply:"That edit is not authorised."});
      const field=session.field_name, value=session.pending_value;
      let pq=db.from("properties").select("*").eq("id",session.property_id).eq("provider_id",account.id);
      const current=await pq.maybeSingle(); if(current.error) throw current.error;
      if(!current.data) return json({handled:true,reply:"Property not found under your account. Nothing was saved."});
      if(field==="available_rooms" && Number(value)>Number(current.data.total_rooms??0)) return json({handled:true,reply:"Available rooms cannot exceed total rooms ("+String(current.data.total_rooms??0)+"). Nothing was saved."});
      const roomTotalFields:any={available_1h_rooms:"total_1h_rooms",available_2h_rooms:"total_2h_rooms",available_3h_rooms:"total_3h_rooms",available_4h_rooms:"total_4h_rooms"};
      if(roomTotalFields[field]) {
        const totalRooms=current.data[roomTotalFields[field]];
        if((totalRooms===null || totalRooms===undefined) && Number(value)>0) return json({handled:true,reply:"The total inventory for this room type has not been configured. Nothing was saved."});
        const headsPerRoom:any={available_1h_rooms:1,available_2h_rooms:2,available_3h_rooms:3,available_4h_rooms:4};
        const maximum=Number(totalRooms)*headsPerRoom[field];
        if(Number(value)>maximum) return json({handled:true,reply:"The available heads cannot exceed the total capacity of "+roomLabels[field]+" rooms ("+String(maximum)+" heads from "+String(totalRooms)+" rooms × "+String(headsPerRoom[field])+" heads per room). Nothing was saved."});
      }
      if(field==="total_rooms" && Number(current.data.available_rooms??0)>Number(value)) return json({handled:true,reply:"Total rooms cannot be less than currently available rooms ("+String(current.data.available_rooms??0)+"). Nothing was saved."});
      const patch:any={[field]:value,updated_at:new Date().toISOString()};
      const availabilityFields=["available_1h_rooms","available_2h_rooms","available_3h_rooms","available_4h_rooms"];
      const isHeadAvailabilityEdit=availabilityFields.includes(field);
      let derivedAvailability:boolean|undefined;
      if(isHeadAvailabilityEdit){
        // Legacy column names end in "_rooms", but these values are available HEAD COUNTS.
        // Keep available_rooms (room count) separate; it cannot be derived reliably from head counts.
        derivedAvailability=availabilityFields.some((availabilityField:string)=>Number(availabilityField===field?value:current.data[availabilityField])>0);
        patch.is_available=derivedAvailability;
      }
      const update=await db.from("properties").update(patch).eq("id",session.property_id).eq("provider_id",account.id).select("*").maybeSingle();
      if(update.error) throw update.error;
      if(!update.data) return json({handled:true,reply:"The property was not updated. Please try again."});
      const oldValues:any={[field]:current.data[field]};
      const newValues:any={[field]:value};
      if(isHeadAvailabilityEdit && current.data.is_available!==derivedAvailability){
        oldValues.is_available=current.data.is_available;
        newValues.is_available=derivedAvailability;
      }
      const audit=await db.from("provider_property_change_log").insert({property_id:session.property_id,provider_id:account.id,changed_by_phone:phone,changed_by_role:"provider",action:isHeadAvailabilityEdit?"availability_and_head_count_update":"update",old_values:oldValues,new_values:newValues});
      if(audit.error) console.error("property change audit insert failed",audit.error);
      await db.from("provider_property_edit_sessions").delete().eq("phone_digits",digits(phone));
      const savedFieldLabel=isHeadAvailabilityEdit?String(field.match(/available_([1-4])h_rooms/)?.[1]??"")+"h rooms":field.replaceAll("_"," ");
      return json({handled:true,reply:"Property successfully saved\nField_updated: "+savedFieldLabel,interactive:{type:"button",body:" ",buttons:[{id:"provider_edit_"+session.property_id,title:"Edit Another Field"},{id:"provider_property_"+session.property_id,title:"Property Details"},{id:"provider_exit_edit_session",title:"Exit"}]}});
    }
    const confirmAvailability = lower.match(/^provider_confirm_availability_([0-9a-f-]{36})$/i);
    if (confirmAvailability) {
      const id = confirmAvailability[1];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let currentQuery = db.from("properties").select("id,name,is_available").eq("id", id).eq("provider_id", account.id);
      const current = await currentQuery.maybeSingle();
      if (current.error) throw current.error;
      if (!current.data) return json({ handled: true, reply: "That property was not found under your provider account." });
      const nextState = current.data.is_available !== true;
      return json({ handled: true, reply: "*PROPERTY STATUS*\n\nCurrent status: " + (current.data.is_available ? "Available" : "Unavailable") + "\nNew status: " + (nextState ? "Available" : "Unavailable") + ".\n\n━━━━━━━━━━━━━━━━━━"+"\n_• Confirm property availability change._",
        interactive: { type: "button", buttons: [
          { id: "provider_toggle_availability_" + id, title: "Confirm & Save" },
          { id: "provider_property_" + id, title: "Cancel" }
        ] } });
    }
    const toggle = lower.match(/^provider_toggle_availability_([0-9a-f-]{36})$/i);
    if (toggle) {
      const id = toggle[1];
      if (!(await canManageProperty(account, id))) return json({ handled: true, reply: viewOnlyReply });
      let currentQuery = db.from("properties").select("id,name,is_available").eq("id", id).eq("provider_id", account.id);
      const current = await currentQuery.maybeSingle();
      if (current.error) throw current.error;
      if (!current.data) return json({ handled: true, reply: "That property was not found under your provider account." });
      let updateQuery = db.from("properties").update({ is_available: !current.data.is_available, updated_at: new Date().toISOString() })
        .eq("id", id).eq("provider_id", account.id).eq("is_available", current.data.is_available);
      const updated = await updateQuery.select("id,name,is_available").maybeSingle();
      if (updated.error) throw updated.error;
      if (!updated.data) return json({ handled: true, reply: "The property changed while you were working. try again." });
      const audit = await db.from("provider_property_change_log").insert({ property_id: id, provider_id: account.id, changed_by_phone: phone, changed_by_role: "provider", action: "availability_change", old_values: { is_available: current.data.is_available }, new_values: { is_available: updated.data.is_available } });
      if (audit.error) console.error("availability audit insert failed", audit.error);
      const availabilityStatus = updated.data.is_available ? "Available" : "Unavailable";
      return json({ handled: true, reply: "Property successfully saved\nField_updated: " + "Availability Status" + "\n\n--------------------------------\nStatus: " + availabilityStatus, interactive: { type: "button", body: " ", buttons: [{ id: "provider_property_" + id, title: "Property Details" }, { id: "main_menu", title: "Main Menu" }] } });
    }
    const open = lower.match(/^provider_property_([0-9a-f-]{36})$/i);
    if (open) {
      const id = open[1];
      let propertyQuery = db.from("properties").select("id,property_no,name,address,city,street,house_number,suburb_name,density_category,property_type,description,price_per_month,price_per_week,price_per_day,price_per_semester,currency,is_available,total_rooms,available_rooms,available_1h_rooms,available_2h_rooms,available_3h_rooms,available_4h_rooms,gender_preference,amenities,campus_name,distance_from_campus,verified").eq("id", id).eq("provider_id", account.id);
      const q = await propertyQuery.maybeSingle();
      if (q.error) throw q.error;
      const p = q.data;
      if (!p) return json({ handled: true, reply: "That property was not found under your provider account." });
      const reply = [
        "*" + (p.name ?? "Unnamed property").toLocaleUpperCase() + "* 🏠",
        "Reference: " + (p.property_no ?? p.id),
        "Gender Preference: " + (p.gender_preference ?? "Not set"),
        "",
        "*LOCATION*",
        p.suburb_name || "Not set",
        "",
        "*RENTAL PRICES*",
        "Monthly: " + (p.currency ?? "$") + " " + (p.price_per_month ?? "Not set"),
        "Weekly: " + (p.price_per_week != null ? (p.currency ?? "$") + " " + p.price_per_week : "_Not set_"),
        "Daily: " + (p.price_per_day != null ? (p.currency ?? "$") + " " + p.price_per_day : "_Not set_"),
        "Semester: " + (p.price_per_semester != null ? (p.currency ?? "USD") + " " + p.price_per_semester : "_Not set_"),
        "",
        "*AVAILABILITY*",
        "Status: " + (p.is_available ? "Available ✅" : "Unavailable ⛔"),
        "Verification: " + (p.verified === true ? "Verified" : "Awaiting verification"),
        "Management: " + (account.verified === true && p.verified === true ? "Enabled" : "View only"),

        "",
        "*ROOMS AVAILABLE* ⛺",
        "1H/R: "+ (p.available_1h_rooms),
        "2H/R: "+ (p.available_2h_rooms),
        "3H/R: "+ (p.available_3h_rooms),
        "4H/R: "+ (p.available_4h_rooms),
        "",
        "*KEY AMENITIES*",
        (Array.isArray(p.amenities) ? p.amenities : (typeof p.amenities==="string" ? p.amenities.split(",") : [])).map((v:any)=>String(v).trim()).filter(Boolean).join(", ") || "Not set",
        "",
        "*DESCRIPTION*",
        "_"+p.description+"_" ?? "_Not set_"
      ].join("\n");
      const manageable = account.verified === true && p.verified === true;
      const actionRows = manageable
        ? [
            { id: "provider_edit_" + p.id, title: "Edit Property Details" },
            { id: "provider_insight_" + p.id, title: "Property Insights" },
            { id: "provider_confirm_availability_" + p.id, title: p.is_available ? "Set Unavailable" : "Set Available" },
            { id: "provider_menu", title: "Main Menu" }
          ]
        : [
            { id: "provider_insight_" + p.id, title: "Property Insights" },
            { id: "provider_menu", title: "Main Menu" }
          ];
      const actionBody = manageable
        ? "Select a property action."
        : "VIEW ONLY: Editing and availability changes are disabled until your provider account and this property are verified.";
      return json({ handled: true, reply: reply.slice(0, 3000), interactive: { type: "list", header: "PROPERTY DETAILS", body: actionBody, button: "Choose an action", sections: [{ title: "PROPERTY ACTIONS", rows: actionRows }] } });
    }
    return json({ handled: true, reply: "Choose Property Account from the Menu to view your properties." });
  } catch (error) {
    console.error("provider-manage-properties failed", error);
    return json({ error: "Unable to manage properties right now." }, 500);
  }
});