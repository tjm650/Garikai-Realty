import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/")({component:Dashboard});
function Dashboard(){return <AdminPage eyebrow="OVERVIEW" title="Administration dashboard" description="A live overview of Garikai Realty operations, memberships, marketing activity and recorded transactions."/>}
