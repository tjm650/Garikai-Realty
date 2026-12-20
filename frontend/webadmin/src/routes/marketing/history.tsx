import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/marketing/history")({component:Page});
function Page(){return <AdminPage eyebrow="MARKETING" title="Campaign History" description="Review recorded campaign status changes and history."/>}
