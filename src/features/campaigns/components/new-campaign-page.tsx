"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { useRevalidate } from "@/lib/api/swr";

import { CAMPAIGNS_PATH, createCampaign, type CampaignInput } from "../api/campaigns";
import { CampaignForm } from "./campaign-form";

export function NewCampaignPage() {
  const router = useRouter();
  const revalidate = useRevalidate();

  async function create(input: CampaignInput) {
    const campaign = await createCampaign(input);
    await revalidate(CAMPAIGNS_PATH);
    toast.success("Campaign draft created");
    router.push(`/campaigns/${campaign.id}`);
  }

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/campaigns" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden /> Campaigns
          </Link>
        }
        title="New campaign"
      />
      <CampaignForm submitLabel="Create draft" onSubmit={create} />
    </>
  );
}
