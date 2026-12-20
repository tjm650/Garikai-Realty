import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/administration/accounts")({component:Page});
function Page(){return <AdminPage eyebrow="ADMINISTRATION" title="Admin Accounts" description="Review authorised AdminAccount records. Base44 invitations remain a separate platform process."/>}
