import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
  type Relation,
} from "typeorm";
import { Peminjaman } from "./Peminjaman";

// Entity Anggota (sekaligus akun pengguna aplikasi)
@Entity({ name: "anggota" })
export class Anggota {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 100 })
  nama: string;

  @Column({ type: "varchar", length: 150, unique: true })
  email: string;

  // select: false agar hash password tidak pernah ikut terkirim di response
  @Column({ type: "varchar", length: 255, select: false })
  password: string;

  @Column({ type: "varchar", length: 20, default: "anggota" })
  role: string;

  @Column({ type: "boolean", default: true })
  emailVerified: boolean;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @OneToMany(() => Peminjaman, (peminjaman) => peminjaman.anggota)
  peminjaman: Relation<Peminjaman[]>;
}
