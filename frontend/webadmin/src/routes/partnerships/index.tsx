import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/partnerships")({component:Page});
function Page(){return <AdminPage eyebrow="BUSINESS PARTNERSHIPS" title="Partnership Records" description="Manage organisational partnership records and their status."/>}
