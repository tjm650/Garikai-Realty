import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/providers/new")({component:Page});
function Page(){return <AdminPage eyebrow="PROVIDER MANAGEMENT" title="Add Provider" description="Register a provider using the approved provider fields and validation."/>}
