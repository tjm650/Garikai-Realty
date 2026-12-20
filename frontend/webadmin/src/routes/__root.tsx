import {createRootRoute,HeadContent,Outlet,Scripts} from "@tanstack/react-router";
import stylesheet from "../styles.css?url";
import {AdminLayout} from "@/components/AdminLayout";
export const Route=createRootRoute({head:()=>({meta:[{charSet:"utf-8"},{name:"viewport",content:"width=device-width, initial-scale=1"},{title:"Garikai Realty Admin Console"}],links:[{rel:"stylesheet",href:stylesheet}]}),component:RootLayout});
function RootLayout(){return <html lang="en"><head><HeadContent/></head><body><AdminLayout><Outlet/></AdminLayout><Scripts/></body></html>}
