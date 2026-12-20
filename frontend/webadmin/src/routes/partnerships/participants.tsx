import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/partnerships/participants")({component:Page});
function Page(){return <AdminPage eyebrow="BUSINESS PARTNERSHIPS" title="Partnership Participants" description="Review participant records associated with business partnerships."/>}
