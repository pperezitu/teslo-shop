import { BeforeInsert, BeforeUpdate, Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { ProductImage } from "./product-image.entity";

@Entity()
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id: string | undefined;

    @Column('text', {
        unique: true,
    })
    title: string | undefined;

    @Column('float', {
        default: 0,
    })
    price: number | undefined;

    @Column({
        type: 'text',
        nullable: true,
    })
    description: string | undefined;

    @Column('text', {
        unique: true,
    })
    slug: string | undefined;

    @Column('int', {
        default: 0,
    })
    stock: number | undefined;

    @Column('text', {
        array: true,
    })
    sizes: string[] | undefined;

    @Column('text')
    gender:string | undefined;

    @Column('text', {
        array: true,
        default: [],
    })
    tags: string[] | undefined;

    // images
    @OneToMany(
        () => ProductImage,
        (productImage) => productImage.product,
        { cascade: true, eager: true }
    )
    images?: ProductImage[];

    @BeforeInsert()
    checkSlugInsert() {
        if (!this.slug) {
            this.slug = this.title
        }

        this.slug = this.slug
            ?.toLowerCase()
            .replaceAll(' ', '_')
            .replaceAll("'", '')
    }

    @BeforeUpdate()
    checkSlugUpdate() {
        this.slug = this.slug
            ?.toLowerCase()
            .replaceAll(' ', '_')
            .replaceAll("'", '')
    }

}
