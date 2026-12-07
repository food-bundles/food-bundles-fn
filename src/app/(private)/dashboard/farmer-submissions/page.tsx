/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  createCommonFilters,
  TableFilters,
} from "../../../../components/filters";
import { AssignAggregatorDialog } from "./_components/AssignAggregatorDialog";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { toast } from "sonner";
import {
  FarmerSubmission,
  SubmissionResponse,
  type SubmissionStage,
  useSubmissions,
} from "@/app/contexts/submission-context";
import { useAuth } from "@/app/contexts/auth-context";
import { getAdminSubmissionColumns } from "./_components/farmer-submissions-columns";
import { ProductVerificationModal } from "../_components/productVerificationModal";
import { useAdminAccess } from "@/app/hooks/useAdminAccess";
import { submissionService } from "@/app/services/submissionServices";
import {
  ReasonConfirmDialog,
  ReverseStatusDialog,
} from "./_components/SubmissionActionDialogs";
import {
  ApproveSubmissionModal,
  PaySubmissionModal,
  VerifySubmissionModal,
} from "./_components/SubmissionStageModals";
import { SubmissionHistoryModal } from "./_components/SubmissionHistoryModal";
import { exportService } from "@/app/services/exportService";
import { AddSubmissionModal } from "./_components/AddSubmissionModal";

// Filter options
// Stages in flow order: submit → approve → verify → pay
const statusOptions = [
  { label: "All stages", value: "all" },
  { label: "Submitted", value: "PENDING" },
  { label: "Counter-offer", value: "NEGOTIATING" },
  { label: "Approved (to verify)", value: "APPROVED" },
  { label: "Verified (to pay)", value: "VERIFIED" },
  { label: "Paid", value: "PAID" },
  { label: "Rejected", value: "REJECTED" },
];

const feedbackStatusOptions = [
  { label: "All Feedback Status", value: "all" },
  { label: "Pending", value: "PENDING" },
  { label: "Accepted", value: "ACCEPTED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Extended", value: "EXTENDED" },
];

const provinceOptions = [
  { label: "All Provinces", value: "all" },
  { label: "Kigali City", value: "Umujyi wa Kigali" },
  { label: "Eastern Province", value: "Iburasirazuba" },
  { label: "Northern Province", value: "Amajyaruguru" },
  { label: "Southern Province", value: "Amajyepfo" },
  { label: "Western Province", value: "Iburengerazuba" },
];


// How often the table refreshes itself while open
const AUTO_REFRESH_MS = 15_000;
export default function FarmerSubmissionsPage() {
  // State for filters
  const [searchValue, setSearchValue] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  // Submissions whose aggregator is being chosen (one from its row, or the selected rows)
  const [assignTargets, setAssignTargets] = useState<FarmerSubmission[] | null>(null);
  const [selectedRows, setSelectedRows] = useState<FarmerSubmission[]>([]);
  const [selectedFeedbackStatus, setSelectedFeedbackStatus] = useState("all");
  const [selectedProvince, setSelectedProvince] = useState("all");
  const [selectedDateRange, setSelectedDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});

  // State for modal
  const [selectedSubmission, setSelectedSubmission] =
    useState<FarmerSubmission | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"view" | "verify" | "edit">(
    "view"
  );

  // State for data
  const [submissions, setSubmissions] = useState<FarmerSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // MODIFIED: Changed approving state and added confirmation dialog state
  const [approving, setApproving] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(
    null
  );

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // State for the new admin override actions (reject / delete / force-complete / reverse-status / payout)
  const [rejectTarget, setRejectTarget] = useState<FarmerSubmission | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<FarmerSubmission | null>(
    null
  );
  // Stage popups: approve (price), verify (weigh), pay (payoutTarget)
  const [approveTarget, setApproveTarget] = useState<FarmerSubmission | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<FarmerSubmission | null>(null);
  const [reverseStatusTarget, setReverseStatusTarget] =
    useState<FarmerSubmission | null>(null);
  const [payoutTarget, setPayoutTarget] = useState<FarmerSubmission | null>(
    null
  );
  const [historyTarget, setHistoryTarget] = useState<FarmerSubmission | null>(
    null
  );
  const [isActionProcessing, setIsActionProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isAddSubmissionOpen, setIsAddSubmissionOpen] = useState(false);

  // Contexts
  const { getAllSubmissions, approveSubmission } = useSubmissions();
  const { can, user: accessUser } = useAdminAccess();
  // Rebuild the action menus once the user's permissions have loaded
  const permissionsKey = `${accessUser?.role ?? ""}:${(accessUser?.permissions || []).join(",")}`;
  const { user } = useAuth();

  // Modal handlers
  const handleOpenModal = (
    submission: FarmerSubmission,
    mode: "view" | "verify" | "edit"
  ) => {
    setSelectedSubmission(submission);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedSubmission(null);
    setModalMode("view");
  };

  const handleModeChange = (mode: "view" | "verify" | "edit") => {
    setModalMode(mode);
  };

  const updateSubmissionInState = (
    submissionId: string,
    changes: Partial<FarmerSubmission>
  ) => {
    setSubmissions((prev) =>
      prev.map((submission) =>
        submission.id === submissionId
          ? { ...submission, ...changes }
          : submission
      )
    );
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTarget) return;
    try {
      setIsActionProcessing(true);
      const response = await submissionService.rejectSubmission(
        rejectTarget.id,
        reason || undefined
      );

      if (response.success) {
        toast.success("Submission rejected successfully!");
        updateSubmissionInState(rejectTarget.id, {
          status: "REJECTED" as const,
          farmerFeedbackStatus: "REJECTED" as const,
        });
        setRejectTarget(null);
      } else {
        toast.error(response.message || "Failed to reject submission");
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to reject submission"
      );
    } finally {
      setIsActionProcessing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsActionProcessing(true);
      const response = await submissionService.deleteSubmission(
        deleteTarget.id
      );

      if (response.success) {
        toast.success("Submission deleted successfully!");
        setSubmissions((prev) =>
          prev.filter((submission) => submission.id !== deleteTarget.id)
        );
        setDeleteTarget(null);
      } else {
        toast.error(response.message || "Failed to delete submission");
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to delete submission"
      );
    } finally {
      setIsActionProcessing(false);
    }
  };

  const handleConfirmReverseStatus = async (
    toStatus: SubmissionStage,
    reason: string
  ) => {
    if (!reverseStatusTarget) return;
    try {
      setIsActionProcessing(true);
      const response = await submissionService.reverseSubmissionStatus(
        reverseStatusTarget.id,
        { toStatus, reason: reason || undefined }
      );

      if (response.success) {
        toast.success(`Submission status reversed to ${toStatus}!`);
        updateSubmissionInState(reverseStatusTarget.id, { status: toStatus });
        setReverseStatusTarget(null);
      } else {
        toast.error(response.message || "Failed to reverse status");
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to reverse status"
      );
    } finally {
      setIsActionProcessing(false);
    }
  };

  // Fetch submissions from the server, applying all current filters/pagination
  /** quiet: an automatic refresh (no spinner, no error toasts) */
  const fetchSubmissions = async (
    page = pagination.page,
    limit = pagination.limit,
    quiet = false
  ) => {
    try {
      if (!quiet) setLoading(true);

      const params: {
        page: number;
        limit: number;
        status?: string;
        feedbackStatus?: string;
        province?: string;
        search?: string;
        dateFrom?: string;
        dateTo?: string;
      } = { page, limit };

      if (searchValue.trim()) params.search = searchValue.trim();
      if (selectedStatus !== "all") params.status = selectedStatus;
      if (selectedFeedbackStatus !== "all")
        params.feedbackStatus = selectedFeedbackStatus;
      if (selectedProvince !== "all") params.province = selectedProvince;
      if (selectedDateRange.from)
        params.dateFrom = selectedDateRange.from.toISOString().split("T")[0];
      if (selectedDateRange.to)
        params.dateTo = selectedDateRange.to.toISOString().split("T")[0];

      const response: SubmissionResponse = await getAllSubmissions(params);

      if (response.success) {
        setSubmissions(response.data);
        setPagination({
          page: response.pagination.currentPage,
          limit: response.pagination.limit,
          total: response.pagination.totalCount,
          totalPages: response.pagination.totalPages,
        });
      } else if (!quiet) {
        toast.error("Failed to fetch submissions");
      }
    } catch (error) {
      console.error("Error fetching submissions:", error);
      if (!quiet) toast.error("Error fetching submissions");
    } finally {
      if (!quiet) setLoading(false);
    }
  };

  // The table follows changes on its own (new submissions, payments confirmed), on the current page and filters
  const refreshRef = useRef(fetchSubmissions);
  refreshRef.current = fetchSubmissions;
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") void refreshRef.current(undefined, undefined, true);
    };
    const timer = setInterval(tick, AUTO_REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  // Refetch (from page 1) whenever a filter changes, debounced
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchSubmissions(1, pagination.limit);
    }, 500);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    searchValue,
    selectedStatus,
    selectedFeedbackStatus,
    selectedProvince,
    selectedDateRange,
  ]);

  const handlePaginationChange = (page: number, limit: number) => {
    fetchSubmissions(page, limit);
  };

  // Get columns for admin view - MODIFIED: Pass the click handler instead
  const columns = useMemo(() => {
    return getAdminSubmissionColumns({
      onApprove: setApproveTarget,
      onVerify: setVerifyTarget,
      onPay: setPayoutTarget,
      onReject: setRejectTarget,
      onDelete: setDeleteTarget,
      onReverseStatus: setReverseStatusTarget,
      onViewHistory: setHistoryTarget,
      onAssignAggregator: (submission: FarmerSubmission) => setAssignTargets([submission]),
      // Each menu action follows its own farmer submissions permission
      can: (action: string) => can("farmer_submissions", action),
      currentUserId: accessUser?.id ?? user?.id,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissionsKey, accessUser?.id, user?.id]);

  // Clear date range filter
  const clearDateRange = () => {
    setSelectedDateRange({});
  };

  // Create filters - with restored date range filter
  const filters = [
    createCommonFilters.search(
      searchValue,
      setSearchValue,
      "Search names, product, or location..."
    ),
    createCommonFilters.status(
      selectedStatus,
      setSelectedStatus,
      statusOptions
    ),
    {
      type: "select" as const,
      key: "feedbackStatus",
      label: "Feedback Status",
      value: selectedFeedbackStatus,
      onChange: setSelectedFeedbackStatus,
      options: feedbackStatusOptions,
    },
    {
      type: "select" as const,
      key: "province",
      label: "Province",
      value: selectedProvince,
      onChange: setSelectedProvince,
      options: provinceOptions,
      className: "text-[10px]",
    },
    // RESTORED: Date range filter for submission date
    {
      type: "dateRange" as const,
      key: "submissionDateRange",
      label: "Submission Date Range",
      value: selectedDateRange,
      onChange: setSelectedDateRange,
    },
  ];

  const handleExport = async (
    _selectedRows: FarmerSubmission[],
    format: "excel" | "csv" | "pdf"
  ) => {
    try {
      setIsExporting(true);
      toast.info(`Generating ${format.toUpperCase()} export...`);

      await exportService.downloadExport("submissions", format, {
        search: searchValue.trim() || undefined,
        status: selectedStatus !== "all" ? selectedStatus : undefined,
        province: selectedProvince !== "all" ? selectedProvince : undefined,
        startDate: selectedDateRange.from
          ? selectedDateRange.from.toISOString().split("T")[0]
          : undefined,
        endDate: selectedDateRange.to
          ? selectedDateRange.to.toISOString().split("T")[0]
          : undefined,
      });

      toast.success("Export downloaded successfully!");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to download export");
    } finally {
      setIsExporting(false);
    }
  };

  // Handle add submission
  const handleAddSubmission = () => {
    setIsAddSubmissionOpen(true);
  };

 

  return (
    <>
      <div className="p-6">
        {/* Many farmers to one aggregator: assign the selected rows together */}
        {can("farmer_submissions", "assign_aggregator") && selectedRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5">
            <p className="text-sm text-green-900">
              {selectedRows.length} submission{selectedRows.length === 1 ? "" : "s"} selected from{" "}
              {new Set(selectedRows.map((s) => s.farmerId)).size} farmer
              {new Set(selectedRows.map((s) => s.farmerId)).size === 1 ? "" : "s"}
            </p>
            <Button variant="green" size="sm" onClick={() => setAssignTargets(selectedRows)}>
              Assign to an aggregator
            </Button>
          </div>
        )}

        <DataTable
          columns={columns}
          data={submissions}
          onSelectionChange={setSelectedRows}
          title="All Farmer Submissions"
          showExport={true}
          onExport={handleExport}
          isExporting={isExporting}
          showAddButton={true}
          onAddButton={handleAddSubmission}
          customFilters={
            <div className="flex items-center gap-4 flex-wrap">
              <TableFilters filters={filters} />
            </div>
          }
          showSearch={false}
          showColumnVisibility={false}
          showPagination={true}
          pagination={pagination}
          onPaginationChange={handlePaginationChange}
          isLoading={loading}
        />

        <AssignAggregatorDialog
          submissions={assignTargets}
          onClose={() => setAssignTargets(null)}
          onDone={() => fetchSubmissions(pagination.page, pagination.limit)}
        />

        {/* REMOVED: Old loading overlay */}
        {/* REPLACED WITH: Confirmation Dialog */}
        <ReasonConfirmDialog
          isOpen={!!rejectTarget}
          title="Reject Submission"
          description="Are you sure you want to reject this submission? The farmer will be notified."
          confirmLabel="Reject"
          isDestructive
          isProcessing={isActionProcessing}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleConfirmReject}
        />

        <ReasonConfirmDialog
          isOpen={!!deleteTarget}
          title="Delete Submission"
          description="Delete this submission? This cannot be undone."
          confirmLabel="Delete"
          isDestructive
          isProcessing={isActionProcessing}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />

        {reverseStatusTarget && (
          <ReverseStatusDialog
            isOpen={!!reverseStatusTarget}
            currentStatus={reverseStatusTarget.status}
            isProcessing={isActionProcessing}
            onClose={() => setReverseStatusTarget(null)}
            onConfirm={handleConfirmReverseStatus}
          />
        )}

        {/* One popup per stage: approve → verify → pay */}
        <ApproveSubmissionModal
          submission={approveTarget}
          onClose={() => setApproveTarget(null)}
          onDone={() => fetchSubmissions(pagination.page, pagination.limit)}
        />
        <VerifySubmissionModal
          submission={verifyTarget}
          onClose={() => setVerifyTarget(null)}
          onDone={() => fetchSubmissions(pagination.page, pagination.limit)}
        />
        <PaySubmissionModal
          submission={payoutTarget}
          onClose={() => setPayoutTarget(null)}
          onDone={() => fetchSubmissions(pagination.page, pagination.limit)}
        />

        <SubmissionHistoryModal
          isOpen={!!historyTarget}
          submissionId={historyTarget?.id ?? null}
          onClose={() => setHistoryTarget(null)}
          onChanged={() => fetchSubmissions(pagination.page, pagination.limit)}
        />

        <AddSubmissionModal
          isOpen={isAddSubmissionOpen}
          onClose={() => setIsAddSubmissionOpen(false)}
          onCreated={() => fetchSubmissions(pagination.page, pagination.limit)}
        />
      </div>

      {/* Product Verification Modal */}
      <ProductVerificationModal
        submission={selectedSubmission}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        mode={modalMode}
        onModeChange={handleModeChange}
        onSuccess={() => fetchSubmissions(pagination.page, pagination.limit)}
      />
    </>
  );
}
