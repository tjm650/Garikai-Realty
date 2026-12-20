import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/membership/packages")({component:Page});
function Page(){return <AdminPage eyebrow="MEMBERSHIP" title="Membership Packages" description="Manage free and premium provider membership packages."/>}
