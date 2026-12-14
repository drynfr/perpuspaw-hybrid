import { Entity, PrimaryColumn, Column, UpdateDateColumn } from "typeorm";

// Entity pengaturan global aplikasi (dikelola Admin)
@Entity({ name: "app_settings" })
export class AppSetting {
  @PrimaryColumn({ type: "varchar", length: 64 })
  key: string;

  @Column({ type: "varchar", length: 255 })
  value: string;

  @UpdateDateColumn({ type: "timestamp" })
  updatedAt: Date;
}
