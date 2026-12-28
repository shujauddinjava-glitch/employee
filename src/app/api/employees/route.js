import { NextResponse } from "next/server";
import { randomBytes, scryptSync } from "crypto";
import { prisma } from "@/lib/prisma";
import { isAdminAccount } from "@/lib/roles";

const SAFE_SELECT = {
  id: true,
  userId: true,
  name: true,
  email: true,
  department: true,
  gender: true,
  phone: true,
  location: true,
  bio: true,
  createdAt: true,
  user: { select: { role: true } },
};

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function GET() {
  try {
    const employees = await prisma.employee.findMany({
      select: SAFE_SELECT,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({
      employees: employees.map(({ user, ...emp }) => ({
        ...emp,
        role: user?.role || "Employee",
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load employees." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      password,
      department,
      role,
      gender,
      phone,
      location,
      bio,
    } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An employee with this email already exists." },
        { status: 409 }
      );
    }

    const assignedRole = isAdminAccount(normalizedEmail)
      ? "Admin"
      : role || "Employee";

    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashPassword(password || "Welcome@123"),
        role: assignedRole,
      },
    });

    let employee;
    try {
      employee = await prisma.employee.create({
        data: {
          userId: createdUser.id,
          name: name.trim(),
          email: normalizedEmail,
          department: department || "General",
          gender: gender || null,
          phone: phone || null,
          location: location || null,
          bio: bio || null,
        },
        select: SAFE_SELECT,
      });
    } catch (empErr) {
      await prisma.user.delete({ where: { id: createdUser.id } }).catch(() => {});
      throw empErr;
    }

    const { user: linkedUser, ...empData } = employee;
    return NextResponse.json(
      { employee: { ...empData, role: linkedUser?.role || assignedRole } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to onboard employee." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id, name, department, role, gender, phone, location, bio } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Employee id is required." },
        { status: 400 }
      );
    }

    const employee = await prisma.employee.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(department !== undefined ? { department } : {}),
        ...(gender !== undefined ? { gender: gender || null } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(location !== undefined ? { location: location || null } : {}),
        ...(bio !== undefined ? { bio: bio || null } : {}),
      },
      select: SAFE_SELECT,
    });

    if (role !== undefined && employee.userId) {
      await prisma.user.update({
        where: { id: employee.userId },
        data: { role },
      });
    }

    const { user: linkedUser, ...empData } = employee;
    return NextResponse.json({
      employee: { ...empData, role: role ?? linkedUser?.role ?? "Employee" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to update employee." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Employee id is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.employee.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (existing?.userId) {
      await prisma.user.delete({ where: { id: existing.userId } });
    } else {
      await prisma.employee.delete({ where: { id } });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to delete employee." },
      { status: 500 }
    );
  }
}
