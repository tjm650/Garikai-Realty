import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/marketing/requests")({component:Page});
function Page(){return <AdminPage eyebrow="MARKETING" title="Marketing Requests" description="Review and manage requests for premium marketing services."/>}
