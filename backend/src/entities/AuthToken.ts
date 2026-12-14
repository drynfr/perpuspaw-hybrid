import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { Anggota } from "./Anggota";

export type AuthTokenPurpose = "verify_email" | "reset_password" | "login_otp";

// Entity token OTP sekali pakai (disimpan dalam bentuk hash SHA-256)
@Entity({ name: "auth_tokens" })
export class AuthToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  anggotaId: number;

  @ManyToOne(() => Anggota, { onDelete: "CASCADE" })
  @JoinColumn({ name: "anggotaId" })
  anggota: Relation<Anggota>;

  @Column({ type: "varchar", length: 32 })
  purpose: AuthTokenPurpose;

  @Column({ type: "varchar", length: 64 })
  tokenHash: string;

  @Column({ type: "timestamp" })
  expiresAt: Date;

  @Column({ type: "timestamp", nullable: true })
  usedAt: Date | null;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
