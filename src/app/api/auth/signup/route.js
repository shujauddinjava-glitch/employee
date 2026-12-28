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

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const adminPrivileged = isAdminAccount(normalizedEmail);
    const assignedRole = adminPrivileged ? "Admin" : "Employee";

    const createdUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashPassword(password),
        role: assignedRole,
      },
    });

    let employee;
    try {
      employee = await prisma.employee.create({
        data: {
          userId: createdUser.id,
          name,
          email: normalizedEmail,
          department: department || "General",
          gender: gender || null,
          phone: phone || null,
          location: location || null,
          bio: bio || null,
          avatar: avatar || null,
        },
        select: {
          id: true,
          userId: true,
          name: true,
          email: true,
          department: true,
          gender: true,
          phone: true,
          location: true,
          bio: true,
          avatar: true,
        },
      });
    } catch (empErr) {
      await prisma.user.delete({ where: { id: createdUser.id } }).catch(() => {});
      throw empErr;
    }

    return NextResponse.json(
      {
        success: true,
        user: {
          ...employee,
          role: createdUser.role,
          isAdmin: adminPrivileged,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to create account." },
      { status: 500 }
    );
  }
}
