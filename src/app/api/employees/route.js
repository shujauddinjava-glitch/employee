import { NextResponse } from "next/server";
import { randomBytes, scryptSync } from "crypto";
import { prisma } from "@/lib/prisma";
import { isAdminAccount } from "@/lib/roles";

const SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  department: true,
  role: true,
  gender: true,
  phone: true,
  location: true,
  bio: true,
  createdAt: true,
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
    return NextResponse.json({ employees });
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
    const existing = await prisma.employee.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An employee with this email already exists." },
        { status: 409 }
      );
    }

    const employee = await prisma.employee.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashPassword(password || "Welcome@123"),
        department: department || "General",
        role: isAdminAccount(normalizedEmail)
          ? "Admin"
          : role || "Employee",
        gender: gender || null,
        phone: phone || null,
        location: location || null,
        bio: bio || null,
      },
      select: SAFE_SELECT,
    });

    return NextResponse.json({ employee }, { status: 201 });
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
        ...(role !== undefined ? { role } : {}),
        ...(gender !== undefined ? { gender: gender || null } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(location !== undefined ? { location: location || null } : {}),
        ...(bio !== undefined ? { bio: bio || null } : {}),
      },
      select: SAFE_SELECT,
    });

    return NextResponse.json({ employee });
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

    await prisma.employee.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to delete employee." },
      { status: 500 }
    );
  }
}
