import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/transactions")({component:Page});
function Page(){return <AdminPage eyebrow="TRANSACTIONS" title="All Transactions" description="Review read-only successful and failed transaction outcomes. No payment actions are available."/>}
