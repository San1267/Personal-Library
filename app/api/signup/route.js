import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validators";

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup data." },
        { status: 400 },
      );
    }

    const { username, email, password } = parsed.data;

    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });

    if (existingEmail) {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUsername) {
      return Response.json(
        { error: "This username is already taken." },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        username,
        email,
        name: username,
        password: hashedPassword,
      },
    });

    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Signup error:", error);
    return Response.json(
      { error: "Something went wrong while creating your account." },
      { status: 500 },
    );
  }
}
