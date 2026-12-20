export type AdminRole="executive"|"customer_service"|"operational"|"finance"|"marketing";
const executive:AdminRole[]=["executive"];
export const navigation=[
{label:"Overview",items:[{label:"Dashboard",href:"/"}]},
{label:"Provider Management",items:[{label:"All Providers",href:"/providers"},{label:"Add Provider",href:"/providers/new"}]},
{label:"Property Management",items:[{label:"All Properties",href:"/properties"},{label:"Add Property",href:"/properties/new"}]},
{label:"Membership",items:[{label:"Membership Packages",href:"/membership/packages"},{label:"Membership Records",href:"/membership/records"}]},
{label:"Marketing",items:[{label:"Marketing Requests",href:"/marketing/requests"},{label:"Premium Marketing Membership Packages",href:"/marketing/packages"},{label:"Active Campaigns",href:"/marketing/campaigns"},{label:"Campaign History",href:"/marketing/history"},{label:"Property Performance Reports",href:"/marketing/reports"}]},
{label:"Transactions",items:[{label:"All Transactions",href:"/transactions"}]},
{label:"Business Partnerships",items:[{label:"Partnership Records",href:"/partnerships"},{label:"Partnership Participants",href:"/partnerships/participants"}]},
{label:"Administration",items:[{label:"Admin Accounts",href:"/administration/accounts",roles:executive},{label:"Admin Activity / Audit Records",href:"/administration/activity",roles:executive}]}
] as {label:string;items:{label:string;href:string;roles?:AdminRole[]}[]}[];
export function visibleNavigation(role:AdminRole){return navigation.map(g=>({...g,items:g.items.filter(i=>!i.roles||i.roles.includes(role))})).filter(g=>g.items.length);}
