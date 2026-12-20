import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/providers")({component:Page});
function Page(){return <AdminPage eyebrow="PROVIDER MANAGEMENT" title="All Providers" description="Manage provider profiles, verification and account status." actionLabel="Add Provider" actionHref="/providers/new"/>}
