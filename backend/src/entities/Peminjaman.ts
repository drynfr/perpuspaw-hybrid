import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  type Relation,
} from "typeorm";
import { Anggota } from "./Anggota";
import { Buku } from "./Buku";

// Entity Peminjaman untuk mencatat transaksi pinjam & kembali buku beserta metadata native (GPS + Foto Bukti Rak)
@Entity({ name: "peminjaman" })
export class Peminjaman {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Anggota, (anggota) => anggota.peminjaman, {
    eager: true,
    onDelete: "RESTRICT",
  })
  anggota: Relation<Anggota>;

  @ManyToOne(() => Buku, (buku) => buku.peminjaman, {
    eager: true,
    onDelete: "RESTRICT",
  })
  buku: Relation<Buku>;

  @Column({ type: "date" })
  tanggalPinjam: string;

  @Column({ type: "date", nullable: true })
  tanggalKembali: string | null;

  @Column({ type: "varchar", length: 20, default: "dipinjam" })
  status: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  lokasiPinjam: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  lokasiKembali: string | null;

  @Column({ type: "text", nullable: true })
  buktiKembali: string | null;
}
