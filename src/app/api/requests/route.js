import { NextResponse } from "next/server";
import {
  createRequest,
  getAllRequests,
  updateRequestStatus,
} from "@/lib/requestsStore";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const moduleFilter = searchParams.get("module");
  const emailFilter = searchParams.get("email")?.trim().toLowerCase();

  let items = getAllRequests();
  if (moduleFilter && moduleFilter !== "All") {
    items = items.filter((r) => r.module === moduleFilter);
  }
  if (emailFilter) {
    items = items.filter((r) => r.employeeEmail === emailFilter);
  }

  return NextResponse.json({ requests: items });
}

export async function POST(request) {
  try {
    const { employeeName, employeeEmail, module, details } =
      await request.json();

    if (!module || !details) {
      return NextResponse.json(
        { error: "Module and details are required." },
        { status: 400 }
      );
    }

    const created = createRequest({
      employeeName,
      employeeEmail,
      module,
      details,
    });
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to submit request." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const { id, status, adminComment } = await request.json();

    if (!id || !["Approved", "Rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Valid request id and status (Approved/Rejected) required." },
        { status: 400 }
      );
    }

    const updated = updateRequestStatus({ id, status, adminComment });
    if (!updated) {
      return NextResponse.json(
        { error: "Request not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to update request." },
      { status: 500 }
    );
  }
}
