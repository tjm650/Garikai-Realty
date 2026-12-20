import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/properties")({component:Page});
function Page(){return <AdminPage eyebrow="PROPERTY MANAGEMENT" title="All Properties" description="Manage property listings, availability, provider associations and verification." actionLabel="Add Property" actionHref="/properties/new"/>}
