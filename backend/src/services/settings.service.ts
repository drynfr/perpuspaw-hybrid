import { AppDataSource } from "../config/data-source";
import { AppSetting } from "../entities/AppSetting";

export const EMAIL_AUTH_SETTING_KEY = "email_auth_enabled";

const settingRepo = () => AppDataSource.getRepository(AppSetting);

// Cek status global: apakah verifikasi email & reset password via noreply aktif
export async function isEmailAuthEnabled(): Promise<boolean> {
  const row = await settingRepo().findOne({
    where: { key: EMAIL_AUTH_SETTING_KEY },
  });
  return row?.value === "true";
}

// Ubah status global oleh Admin
export async function setEmailAuthEnabled(enabled: boolean): Promise<boolean> {
  const setting = settingRepo().create({
    key: EMAIL_AUTH_SETTING_KEY,
    value: enabled ? "true" : "false",
  });
  await settingRepo().save(setting);
  return enabled;
}
