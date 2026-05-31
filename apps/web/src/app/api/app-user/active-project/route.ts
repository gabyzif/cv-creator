import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../../server/auth/auth-options";
import { updateUserActiveProjectId } from "../../../../server/users/user-store";

const activeProjectPayloadSchema = z.object({
  activeProjectId: z.string().trim().min(1).nullable()
});

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        error: "Unauthorized"
      },
      {
        status: 401
      }
    );
  }

  const body = activeProjectPayloadSchema.parse(await request.json());
  const updatedUser = await updateUserActiveProjectId(session.user.id, body.activeProjectId);

  if (!updatedUser) {
    return NextResponse.json(
      {
        error: "Could not update active project"
      },
      {
        status: 400
      }
    );
  }

  return NextResponse.json({
    activeProjectId: updatedUser.activeProjectId
  });
}
