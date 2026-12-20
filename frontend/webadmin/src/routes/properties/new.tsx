import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/properties/new")({component:Page});
function Page(){return <AdminPage eyebrow="PROPERTY MANAGEMENT" title="Add Property" description="Create a property record with provider, room, pricing and location details."/>}
