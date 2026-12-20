import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/marketing/reports")({component:Page});
function Page(){return <AdminPage eyebrow="MARKETING" title="Property Performance Reports" description="Prepare and review recorded property performance reports."/>}
