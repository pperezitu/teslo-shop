import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Repository } from 'typeorm';
import { ProductImage } from './entities';
import { PaginationDto } from 'src/common/dtos/pagination.dto';

// UUID validation without ESM deps
const isUUID = (term: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(term);
};

@Injectable()
export class ProductsService {

  private readonly logger = new Logger('ProductsService');

  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(ProductImage)
    private readonly productsImageRepository: Repository<ProductImage>
  ) {}

  async create(createProductDto: CreateProductDto) {    
    try {

      const { images = [], ...productDetails} = createProductDto;

      const producto = this.productsRepository.create({
        ...productDetails,
        images: images.map( image => this.productsImageRepository.create({ url: image }) )
      });
      await this.productsRepository.save(producto);

      return { ...producto, images };
      
    } catch (error: any) {
      this.handleDBExceptions(error);
    }
  }

  // TODO: Paginar resultados
  async findAll( paginationDto: PaginationDto ) {

    const { limit = 10, offset = 0 } = paginationDto;

    const products = await this.productsRepository.find({
      take: limit,
      skip: offset,
      relations: {
        images: true
      }
      
    });

    return products.map( (product) => ({
      ...product,
      // images: product.images.map( img => img.url )
      images: (product.images ?? []).map( img => img.url )
    }));
  }

  async findOne(term: string) {
    
    let product: Product | null;

    if (isUUID(term)) 
      product = await this.productsRepository.findOneBy({ id: term });
    else {
      const queryBuilder = this.productsRepository.createQueryBuilder('prod');
      product = await queryBuilder
      .where('UPPER(title) =:title or slug =:slug', { 
        title: term.toUpperCase(), 
        slug: term.toLowerCase()
      })
      .leftJoinAndSelect( 'prod.images', 'productImages' )
      .getOne();
      //product = await this.productsRepository.findOneBy({ slug: term });
    }

    if (!product) 
      throw new NotFoundException(`Product with id ${term} not found`);

    return product;
  }

  async findOnePlain(term: string) {
    const { images = [], ...rest } = await this.findOne(term);
    return {
      ...rest,
      images: images.map( image => image.url )
    }
  }

  async update(id: string, updateProductDto: UpdateProductDto) {

    const product = await this.productsRepository.preload({
      id,
      ...updateProductDto,
      images:[]
    })

    if (!product) throw new NotFoundException(`Product with id ${id} not found`);

    try {
      await this.productsRepository.save(product);
      return product;      
    } catch (error: any) {
      this.handleDBExceptions(error);
    }
    
  }

  async remove(id: string) {
    const product = await this.findOne(id);
    await this.productsRepository.remove(product);
  }

  private handleDBExceptions(error: any) {
    if (error?.code === '23505') {
        throw new BadRequestException('A product with the same title or slug already exists');
    } 
    this.logger.error('Error creating product:', error);
      throw new InternalServerErrorException('Error no esperado al crear el producto, revisar server logs');
  }
}
