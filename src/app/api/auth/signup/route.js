import { NextResponse } from "next/server";
import { randomBytes, scryptSync } from "crypto";
import { prisma } from "@/lib/prisma";
import { isAdminAccount } from "@/lib/roles";

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      password,
      department,
      gender,
      phone,
      location,
      bio,
      avatar,
    } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.employee.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const adminPrivileged = isAdminAccount(normalizedEmail);

    const employee = await prisma.employee.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashPassword(password),
        department: department || "General",
        role: adminPrivileged ? "Admin" : "Employee",
        gender: gender || null,
        phone: phone || null,
        location: location || null,
        bio: bio || null,
        avatar: avatar || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true,
        gender: true,
        phone: true,
        location: true,
        bio: true,
        avatar: true,
      },
    });

    return NextResponse.json(
      { success: true, user: { ...employee, isAdmin: adminPrivileged } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to create account." },
      { status: 500 }
    );
  }
}
