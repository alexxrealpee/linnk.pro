import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { db } from "@/lib/db";
import { ConflictError } from "@/lib/db/repository";
import { toDashboardProfile } from "@/lib/profile";
import {
  isValidUsername,
  normalizeUsername,
  registerSchema,
} from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const username = normalizeUsername(parsed.data.username);
    const usernameCheck = isValidUsername(username);
    if (!usernameCheck.valid) {
      return NextResponse.json(
        { error: usernameCheck.reason },
        { status: 400 }
      );
    }

    const existingEmail = await db.findUserByEmail(email);
    if (existingEmail) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con ese correo." },
        { status: 409 }
      );
    }

    const available = await db.isUsernameAvailable(username);
    if (!available) {
      return NextResponse.json(
        { error: `El enlace linnk.pro/${username} ya está ocupado.` },
        { status: 409 }
      );
    }

    const user = await db.createUser({
      email,
      passwordHash: hashPassword(parsed.data.password),
      username,
      displayName: parsed.data.displayName,
    });

    await setSessionCookie(user.id);
    const links = await db.listLinksByUser(user.id);
    return NextResponse.json(
      { profile: toDashboardProfile(user, links) },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "No pudimos crear tu cuenta. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
