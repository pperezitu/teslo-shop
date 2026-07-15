import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Product } from "./";

@Entity()
export class ProductImage {
    
    @PrimaryGeneratedColumn()
    id: number | undefined;
    @Column('text')
    url: string | undefined;

    @ManyToOne(
        () => Product,
        (product) => product.images
    )
    product: Product | undefined;
}   