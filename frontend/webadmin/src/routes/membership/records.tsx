import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/membership/records")({component:Page});
function Page(){return <AdminPage eyebrow="MEMBERSHIP" title="Membership Records" description="Review provider membership records, periods and recorded statuses."/>}
