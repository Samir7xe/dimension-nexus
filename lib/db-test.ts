import { prisma } from "@/lib/prisma";

export async function testDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return {
      success: true,
      message: "Database connected successfully",
    };
  } catch (error) {
    console.error("Database connection failed:", error);

    return {
      success: false,
      message: "Database connection failed",
    };
  }
}
