import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  authenticate,
  clearSessionCookie,
  createSession,
  deleteSession,
  getSessionToken,
  getSessionUser,
  registerUser,
  setSessionCookie,
} from "@/lib/auth.server";

const email = z.string().trim().email("Informe um e-mail válido").max(254);
const password = z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(200);

export const getCurrentUser = createServerFn({ method: "GET" }).handler(() => getSessionUser());

export const login = createServerFn({ method: "POST" })
  .validator(z.object({ email, password: z.string().min(1).max(200) }))
  .handler(({ data }) => {
    const user = authenticate(data.email, data.password);
    if (!user) {
      throw Object.assign(new Error("E-mail ou senha inválidos."), { status: 401 });
    }
    setSessionCookie(createSession(user.id));
    return { user };
  });

export const register = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email,
      password,
      fullName: z.string().trim().max(60).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await registerUser(data);
    setSessionCookie(createSession(user.id));
    return { user };
  });

export const logout = createServerFn({ method: "POST" }).handler(() => {
  deleteSession(getSessionToken());
  clearSessionCookie();
  return { ok: true };
});
