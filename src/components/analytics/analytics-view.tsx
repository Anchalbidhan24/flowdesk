"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Download,
  Eye,
  Heart,
  Printer,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useStudio } from "@/components/providers/studio-provider";
import { PLATFORM_MAP } from "@/lib/platforms";
import { formatCompactNumber, formatReadableDate } from "@/lib/formatters";
import {
  CampaignStatusBadge,
  ClientAvatar,
  DemoBadge,
  PlatformBadge,
} from "@/components/shared/platform-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type DateRangeKey = "7d" | "14d" | "30d";

export function AnalyticsView({
  lockedClientId,
}: {
  lockedClientId?: string;
} = {}) {
  const {
    clients,
    posts,
    tasks,
    campaigns,
    accounts,
    selectedClientId,
    getClientAnalytics,
    analytics: workspaceAnalytics,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [reportLevel, setReportLevel] = useState<"workspace" | "client">(
    lockedClientId || selectedClientId !== "all" ? "client" : "workspace"
  );
  const [clientId, setClientId] = useState<string>(
    lockedClientId ??
      (selectedClientId !== "all"
        ? selectedClientId
        : activeClients[0]?.id ?? "")
  );
  const [dateRange, setDateRange] = useState<DateRangeKey>("14d");
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (lockedClientId) {
      setReportLevel("client");
      setClientId(lockedClientId);
    } else if (selectedClientId !== "all") {
      setReportLevel("client");
      setClientId(selectedClientId);
    }
  }, [lockedClientId, selectedClientId]);

  const effectiveClient = useMemo(
    () => clients.find((c) => c.id === clientId),
    [clients, clientId]
  );

  const rangeDays = dateRange === "7d" ? 7 : dateRange === "14d" ? 14 : 30;

  const activeAnalytics = useMemo(() => {
    if (reportLevel === "client" && clientId) {
      return getClientAnalytics(clientId) ?? workspaceAnalytics;
    }
    return workspaceAnalytics;
  }, [reportLevel, clientId, getClientAnalytics, workspaceAnalytics]);

  const seriesSlice = useMemo(
    () => activeAnalytics.dailySeries.slice(-rangeDays),
    [activeAnalytics.dailySeries, rangeDays]
  );

  // Real workspace volume metrics (not simulated!)
  const workspaceVolumeData = useMemo(() => {
    return activeClients.map((cli) => {
      const cPosts = posts.filter((p) => p.clientId === cli.id);
      return {
        name: cli.logoText,
        brandName: cli.brandName,
        published: cPosts.filter((p) => p.status === "Published").length,
        scheduled: cPosts.filter((p) => p.status === "Scheduled").length,
        drafts: cPosts.filter((p) => p.status === "Draft").length,
        pendingApproval: cPosts.filter(
          (p) => p.approval.status === "Pending Review"
        ).length,
      };
    });
  }, [activeClients, posts]);

  const workspaceSummaryCounts = useMemo(() => {
    const published = posts.filter((p) => p.status === "Published").length;
    const scheduled = posts.filter((p) => p.status === "Scheduled").length;
    const approvalBacklog = posts.filter(
      (p) => p.approval.status === "Pending Review"
    ).length;
    const completedTasks = tasks.filter((t) => t.status === "Completed").length;
    const taskRate =
      tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
    return { published, scheduled, approvalBacklog, completedTasks, taskRate };
  }, [posts, tasks]);

  const clientPosts = useMemo(
    () => posts.filter((p) => p.clientId === clientId),
    [posts, clientId]
  );
  const clientCampaigns = useMemo(
    () => campaigns.filter((c) => c.clientId === clientId),
    [campaigns, clientId]
  );
  const clientAccountsCount = useMemo(
    () => accounts.filter((a) => a.clientId === clientId).length,
    [accounts, clientId]
  );

  const handleExportCsv = () => {
    const header = [
      "Scope",
      "Date",
      "Simulated_Engagement",
      "Simulated_Reach",
      "Simulated_Impressions",
      "Simulated_Likes",
      "Simulated_Comments",
      "Simulated_Shares",
      "Simulated_Clicks",
    ];
    const scopeName =
      reportLevel === "client" && effectiveClient
        ? effectiveClient.brandName
        : "All Active Clients";
    const rows = seriesSlice.map((pt) => [
      `"${scopeName}"`,
      pt.date,
      pt.engagement,
      pt.reach,
      pt.impressions,
      pt.likes,
      pt.comments,
      pt.shares,
      pt.clicks,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowdesk-report-${
      reportLevel === "client" && effectiveClient
        ? effectiveClient.brandName.toLowerCase().replace(/\s+/g, "-")
        : "workspace"
    }-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported report CSV.");
  };

  const handlePrintReport = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge label="Simulated engagement metrics" />
            <span className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
              Local content &amp; task counts are live
            </span>
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
            {reportLevel === "client" && effectiveClient
              ? `${effectiveClient.brandName} — Client analytics & monthly report`
              : "Workspace analytics & cross-client summary"}
          </h2>
          <p className="max-w-2xl text-xs text-[#686761]">
            {activeAnalytics.disclaimer}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!lockedClientId && (
            <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-1">
              <button
                type="button"
                onClick={() => setReportLevel("workspace")}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                  reportLevel === "workspace"
                    ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                    : "text-[#686761] hover:text-[#272727]"
                }`}
              >
                Workspace
              </button>
              <button
                type="button"
                onClick={() => setReportLevel("client")}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                  reportLevel === "client"
                    ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                    : "text-[#686761] hover:text-[#272727]"
                }`}
              >
                Client report
              </button>
            </div>
          )}

          {!lockedClientId && reportLevel === "client" && (
            <Select
              value={clientId}
              onValueChange={(v) => setClientId(v ?? activeClients[0]?.id ?? "")}
            >
              <SelectTrigger className="h-9 w-44 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs font-medium">
                <SelectValue placeholder="Choose client" />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                {activeClients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.brandName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-1">
            {(["7d", "14d", "30d"] as DateRangeKey[]).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setDateRange(range)}
                className={`rounded px-2.5 py-1 text-xs font-medium uppercase transition-colors ${
                  dateRange === range
                    ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                    : "text-[#686761] hover:text-[#272727]"
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
          >
            <Download className="size-3.5" />
            CSV
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrintReport}
            className="h-9 gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
          >
            <Printer className="size-3.5" />
            Print
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Refresh analytics"
            onClick={() => {
              setIsRefreshing(true);
              setTimeout(() => setIsRefreshing(false), 350);
            }}
            className="h-9 w-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </section>

      {/* WORKSPACE LEVEL */}
      {reportLevel === "workspace" && (
        <>
          <section className="grid grid-cols-2 divide-x divide-y divide-[#E8E5DE] overflow-hidden rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] xl:grid-cols-4 xl:divide-y-0">
            <div className="p-4">
              <p className="text-xs text-[#686761]">Published posts (live)</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {workspaceSummaryCounts.published}
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                Across {activeClients.length} active clients
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#686761]">Scheduled posts (live)</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {workspaceSummaryCounts.scheduled}
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                Planned in local queue
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#686761]">Approval backlog (live)</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {workspaceSummaryCounts.approvalBacklog}
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                Awaiting client review
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#686761]">Task completion (live)</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {workspaceSummaryCounts.taskRate}%
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                {workspaceSummaryCounts.completedTasks} of {tasks.length} tasks
                done
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-[#272727]">
                  Content volume by client (live records)
                </h3>
                <p className="text-xs text-[#686761]">
                  Published, scheduled, and draft distribution across roster
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={workspaceVolumeData}
                    margin={{ top: 10, right: 10, left: -14, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E8E5DE"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8E5DE",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="published"
                      name="Published"
                      fill="#53664D"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="scheduled"
                      name="Scheduled"
                      fill="#806746"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="drafts"
                      name="Drafts"
                      fill="#DDD9D0"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-[#272727]">
                    Cross-client engagement trend
                  </h3>
                  <p className="text-xs text-[#686761]">
                    Simulated agency rollup ({rangeDays} days)
                  </p>
                </div>
                <DemoBadge label="Simulated" />
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={seriesSlice}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E8E5DE"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8E5DE",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="engagement"
                      name="Simulated Engagement"
                      stroke="#786494"
                      fill="#EAE5F4"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )}

      {/* CLIENT LEVEL & MONTHLY REPORT */}
      {reportLevel === "client" && (
        <>
          {/* Client Monthly Report Header Card */}
          {effectiveClient && (
            <section className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-center gap-3">
                  <ClientAvatar client={effectiveClient} size="lg" />
                  <div>
                    <h3 className="text-base font-semibold text-[#272727]">
                      Monthly client report — {effectiveClient.brandName}
                    </h3>
                    <p className="text-xs text-[#686761]">
                      {effectiveClient.industry} • {clientAccountsCount} social
                      account(s) • {clientPosts.length} local post(s) • Target:{" "}
                      {effectiveClient.monthlyContentTarget}/mo
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md border border-[#272727] bg-[#272727] px-2.5 py-1 font-medium text-[#FFFFFF]">
                    {clientPosts.filter((p) => p.status === "Published").length}{" "}
                    Published
                  </span>
                  <span className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2.5 py-1 font-medium text-[#272727]">
                    {clientPosts.filter((p) => p.status === "Scheduled").length}{" "}
                    Scheduled
                  </span>
                  <span className="rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2.5 py-1 font-medium text-[#686761]">
                    {
                      clientPosts.filter(
                        (p) => p.approval.status === "Pending Review"
                      ).length
                    }{" "}
                    Pending review
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Client Simulated Metrics */}
          <section className="grid grid-cols-2 divide-x divide-y divide-[#E8E5DE] overflow-hidden rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] xl:grid-cols-4 xl:divide-y-0">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                  <Heart className="size-4" />
                </span>
                <DemoBadge label="Simulated" />
              </div>
              <p className="mt-3 text-xs text-[#686761]">Total engagement</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {formatCompactNumber(
                  seriesSlice.reduce((s, p) => s + p.engagement, 0)
                )}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                  <Eye className="size-4" />
                </span>
                <DemoBadge label="Simulated" />
              </div>
              <p className="mt-3 text-xs text-[#686761]">
                Reach / Impressions
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {formatCompactNumber(
                  seriesSlice.reduce((s, p) => s + p.reach, 0)
                )}{" "}
                /{" "}
                {formatCompactNumber(
                  seriesSlice.reduce((s, p) => s + p.impressions, 0)
                )}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                  <TrendingUp className="size-4" />
                </span>
                <DemoBadge label="Simulated" />
              </div>
              <p className="mt-3 text-xs text-[#686761]">Follower growth</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                +{activeAnalytics.followerGrowthPct}%
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                  <Users className="size-4" />
                </span>
                <DemoBadge label="Simulated" />
              </div>
              <p className="mt-3 text-xs text-[#686761]">Engagement rate</p>
              <p className="mt-1 text-2xl font-semibold text-[#272727]">
                {activeAnalytics.engagementRate}%
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#272727]">
                  Engagement breakdown
                </h3>
                <DemoBadge label="Simulated" />
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={seriesSlice}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E8E5DE"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8E5DE",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="likes"
                      name="Likes"
                      stroke="#272727"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="comments"
                      name="Comments"
                      stroke="#786494"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="shares"
                      name="Shares"
                      stroke="#53664D"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#272727]">
                  Platform performance
                </h3>
                <DemoBadge label="Simulated" />
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={activeAnalytics.platformBreakdown.map((p) => ({
                      name: PLATFORM_MAP[p.platform].name,
                      engagement: p.engagement,
                    }))}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E8E5DE"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#686761" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8E5DE",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="engagement"
                      name="Simulated Engagement"
                      fill="#272727"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Campaign Performance + Best-Performing Posts */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#272727]">
                  Campaign performance summary
                </h3>
                <DemoBadge label="Client scope" />
              </div>
              {clientCampaigns.length === 0 ? (
                <p className="text-xs text-[#686761]">
                  No campaigns created for this client yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {clientCampaigns.map((camp) => {
                    const linked = clientPosts.filter(
                      (p) => p.campaignId === camp.id
                    ).length;
                    return (
                      <Link
                        key={camp.id}
                        href={`/campaigns/${camp.id}`}
                        className="block rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5 transition-colors hover:border-[#272727]/40 hover:bg-[#EFEEE9]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#272727]">
                            {camp.name}
                          </span>
                          <CampaignStatusBadge status={camp.status} />
                        </div>
                        <p className="mt-1 text-xs text-[#686761]">
                          {formatReadableDate(camp.startDate)} –{" "}
                          {formatReadableDate(camp.endDate)} • {linked}/
                          {camp.contentTarget} posts
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#272727]">
                  Best-performing posts
                </h3>
                <DemoBadge label="Simulated" />
              </div>
              <div className="space-y-2.5">
                {activeAnalytics.topPosts.map((tp) => (
                  <div
                    key={tp.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={tp.platform} compact />
                        <span className="truncate text-xs font-semibold text-[#272727]">
                          {tp.title}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#686761]">
                        {tp.likes.toLocaleString()} likes •{" "}
                        {tp.reach.toLocaleString()} reach
                      </p>
                    </div>
                    <span className="rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2.5 py-0.5 text-xs font-semibold text-[#272727]">
                      {tp.engagementRate}% ER
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
