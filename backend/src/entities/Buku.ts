import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  type Relation,
} from "typeorm";
import { Peminjaman } from "./Peminjaman";

// Entity Buku untuk menyimpan data koleksi perpustakaan
@Entity({ name: "buku" })
export class Buku {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 200 })
  judul: string;

  @Column({ type: "varchar", length: 150 })
  penulis: string;

  @Column({ type: "varchar", length: 30, unique: true })
  isbn: string;

  @Column({ type: "int", default: 0 })
  stok: number;

  @OneToMany(() => Peminjaman, (peminjaman) => peminjaman.buku)
  peminjaman: Relation<Peminjaman[]>;
}
