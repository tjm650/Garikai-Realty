import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/marketing/packages")({component:Page});
function Page(){return <AdminPage eyebrow="MARKETING" title="Premium Marketing Membership Packages" description="Manage premium marketing membership packages and prices."/>}
