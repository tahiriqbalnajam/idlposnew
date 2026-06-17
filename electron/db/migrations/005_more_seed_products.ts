import type Database from 'better-sqlite3'
import type { Migration } from './runner'

/**
 * Seed additional sample products (bringing total to 100+) for stores
 * that already ran the original seed migration.
 */
export const migration005MoreSeedProducts: Migration = {
  version: 5,
  name: 'more_seed_products',
  up: (db: Database.Database) => {
    const insertCategory = db.prepare(
      'INSERT OR IGNORE INTO categories (name, sort_order) VALUES (?, ?)'
    )
    const categories = [
      ['Grocery', 1],
      ['Beverages', 2],
      ['Electronics', 3],
      ['Bakery', 4],
    ] as const
    for (const [name, sort] of categories) {
      insertCategory.run(name, sort)
    }

    const getCategory = db.prepare('SELECT id FROM categories WHERE name = ?')
    const groceryId = (getCategory.get('Grocery') as { id: number } | undefined)?.id ?? 1
    const beveragesId = (getCategory.get('Beverages') as { id: number } | undefined)?.id ?? 2
    const electronicsId = (getCategory.get('Electronics') as { id: number } | undefined)?.id ?? 3
    const bakeryId = (getCategory.get('Bakery') as { id: number } | undefined)?.id ?? 4

    const insertProduct = db.prepare(
      `INSERT OR IGNORE INTO products
        (sku, barcode, name, category_id, price, cost, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )

    const extraProducts = [
      // Beverages
      { sku: 'BEV006', barcode: null, name: 'Mango Juice 1L', category: beveragesId, price: 185, cost: 130, stock: 32 },
      { sku: 'BEV007', barcode: null, name: 'Lemon Soda 500ml', category: beveragesId, price: 90, cost: 65, stock: 48 },
      { sku: 'BEV008', barcode: null, name: 'Energy Drink 250ml', category: beveragesId, price: 220, cost: 160, stock: 60 },
      { sku: 'BEV009', barcode: null, name: 'Green Tea Bottle', category: beveragesId, price: 150, cost: 100, stock: 40 },
      { sku: 'BEV010', barcode: null, name: 'Iced Coffee 300ml', category: beveragesId, price: 200, cost: 140, stock: 25 },
      { sku: 'BEV011', barcode: null, name: 'Sparkling Water 500ml', category: beveragesId, price: 120, cost: 85, stock: 45 },
      { sku: 'BEV012', barcode: null, name: 'Sports Drink 500ml', category: beveragesId, price: 140, cost: 95, stock: 50 },

      // Bakery
      { sku: 'BAK005', barcode: null, name: 'Bagel', category: bakeryId, price: 110, cost: 65, stock: 18 },
      { sku: 'BAK006', barcode: null, name: 'Danish Pastry', category: bakeryId, price: 160, cost: 95, stock: 14 },
      { sku: 'BAK007', barcode: null, name: 'Cinnamon Roll', category: bakeryId, price: 130, cost: 75, stock: 20 },
      { sku: 'BAK008', barcode: null, name: 'Whole Wheat Bread', category: bakeryId, price: 95, cost: 60, stock: 22 },
      { sku: 'BAK009', barcode: null, name: 'Butter Cookie Pack', category: bakeryId, price: 180, cost: 110, stock: 30 },
      { sku: 'BAK010', barcode: null, name: 'Chocolate Muffin', category: bakeryId, price: 170, cost: 100, stock: 28 },
      { sku: 'BAK011', barcode: null, name: 'Pretzel', category: bakeryId, price: 90, cost: 55, stock: 35 },
      { sku: 'BAK012', barcode: null, name: 'Cheesecake Slice', category: bakeryId, price: 250, cost: 150, stock: 12 },

      // Electronics
      { sku: 'ELE005', barcode: null, name: 'HDMI Cable 2m', category: electronicsId, price: 950, cost: 600, stock: 20 },
      { sku: 'ELE006', barcode: null, name: 'Earbuds', category: electronicsId, price: 2200, cost: 1400, stock: 15 },
      { sku: 'ELE007', barcode: null, name: 'Power Bank 10000mAh', category: electronicsId, price: 2800, cost: 1800, stock: 12 },
      { sku: 'ELE008', barcode: null, name: 'Phone Case', category: electronicsId, price: 450, cost: 250, stock: 40 },
      { sku: 'ELE009', barcode: null, name: 'Screen Protector', category: electronicsId, price: 300, cost: 150, stock: 55 },
      { sku: 'ELE010', barcode: null, name: 'Laptop Stand', category: electronicsId, price: 1800, cost: 1100, stock: 10 },
      { sku: 'ELE011', barcode: null, name: 'Desk Lamp LED', category: electronicsId, price: 1500, cost: 900, stock: 14 },
      { sku: 'ELE012', barcode: null, name: 'Extension Cord 5m', category: electronicsId, price: 1100, cost: 700, stock: 18 },

      // Grocery
      { sku: 'GRO009', barcode: null, name: 'Salt 800g', category: groceryId, price: 50, cost: 35, stock: 150 },
      { sku: 'GRO010', barcode: null, name: 'Black Pepper 50g', category: groceryId, price: 120, cost: 80, stock: 70 },
      { sku: 'GRO011', barcode: null, name: 'Turmeric 100g', category: groceryId, price: 90, cost: 55, stock: 85 },
      { sku: 'GRO012', barcode: null, name: 'Chilli Powder 100g', category: groceryId, price: 110, cost: 70, stock: 75 },
      { sku: 'GRO013', barcode: null, name: 'Yogurt 500g', category: groceryId, price: 140, cost: 95, stock: 60 },
      { sku: 'GRO014', barcode: null, name: 'Butter 200g', category: groceryId, price: 220, cost: 150, stock: 40 },
      { sku: 'GRO015', barcode: null, name: 'Cheese 200g', category: groceryId, price: 380, cost: 260, stock: 35 },
      { sku: 'GRO016', barcode: null, name: 'Honey 500g', category: groceryId, price: 650, cost: 450, stock: 25 },
      { sku: 'GRO017', barcode: null, name: 'Jam 450g', category: groceryId, price: 280, cost: 190, stock: 30 },
      { sku: 'GRO018', barcode: null, name: 'Vinegar 500ml', category: groceryId, price: 150, cost: 100, stock: 45 },
      { sku: 'GRO019', barcode: null, name: 'Soy Sauce 300ml', category: groceryId, price: 200, cost: 130, stock: 40 },
      { sku: 'GRO020', barcode: null, name: 'Ketchup 500g', category: groceryId, price: 180, cost: 120, stock: 50 },

      // Snacks
      { sku: 'SNK004', barcode: null, name: 'Mixed Nuts 200g', category: groceryId, price: 450, cost: 300, stock: 30 },
      { sku: 'SNK005', barcode: null, name: 'Popcorn Pack', category: groceryId, price: 70, cost: 45, stock: 90 },
      { sku: 'SNK006', barcode: null, name: 'Energy Bar', category: groceryId, price: 120, cost: 80, stock: 75 },
      { sku: 'SNK007', barcode: null, name: 'Fruit Roll', category: groceryId, price: 50, cost: 30, stock: 100 },
      { sku: 'SNK008', barcode: null, name: 'Cheese Puffs', category: groceryId, price: 90, cost: 55, stock: 80 },

      // Cleaning & Household
      { sku: 'CLN003', barcode: null, name: 'Toothpaste 150g', category: groceryId, price: 160, cost: 105, stock: 60 },
      { sku: 'CLN004', barcode: null, name: 'Toothbrush Single', category: groceryId, price: 80, cost: 45, stock: 100 },
      { sku: 'CLN005', barcode: null, name: 'Shampoo 400ml', category: groceryId, price: 520, cost: 340, stock: 25 },
      { sku: 'CLN006', barcode: null, name: 'Conditioner 200ml', category: groceryId, price: 380, cost: 240, stock: 22 },
      { sku: 'CLN007', barcode: null, name: 'Body Wash 250ml', category: groceryId, price: 350, cost: 220, stock: 28 },
      { sku: 'CLN008', barcode: null, name: 'Facial Tissues Pack', category: groceryId, price: 120, cost: 75, stock: 65 },
      { sku: 'CLN009', barcode: null, name: 'Garbage Bags 30pc', category: groceryId, price: 200, cost: 120, stock: 40 },
      { sku: 'CLN010', barcode: null, name: 'Air Freshener', category: groceryId, price: 280, cost: 170, stock: 20 },

      // Personal Care
      { sku: 'PER001', barcode: null, name: 'Hand Cream 100ml', category: groceryId, price: 240, cost: 150, stock: 30 },
      { sku: 'PER002', barcode: null, name: 'Lip Balm', category: groceryId, price: 130, cost: 80, stock: 55 },
      { sku: 'PER003', barcode: null, name: 'Razor Blade Pack', category: groceryId, price: 420, cost: 270, stock: 18 },
      { sku: 'PER004', barcode: null, name: 'Cotton Swabs Box', category: groceryId, price: 100, cost: 60, stock: 70 },
      { sku: 'PER005', barcode: null, name: 'Sanitizer 250ml', category: groceryId, price: 190, cost: 110, stock: 45 },

      // Baby & Kids
      { sku: 'BBY001', barcode: null, name: 'Baby Wipes Pack', category: groceryId, price: 300, cost: 190, stock: 35 },
      { sku: 'BBY002', barcode: null, name: 'Baby Powder 200g', category: groceryId, price: 220, cost: 140, stock: 25 },
      { sku: 'BBY003', barcode: null, name: 'Baby Lotion 200ml', category: groceryId, price: 280, cost: 170, stock: 20 },
      { sku: 'BBY004', barcode: null, name: 'Kids Toothpaste', category: groceryId, price: 150, cost: 90, stock: 30 },

      // Stationery
      { sku: 'STN001', barcode: null, name: 'Notebook A5', category: groceryId, price: 110, cost: 65, stock: 80 },
      { sku: 'STN002', barcode: null, name: 'Ballpoint Pen Pack', category: groceryId, price: 90, cost: 50, stock: 100 },
      { sku: 'STN003', barcode: null, name: 'Sticky Notes Pack', category: groceryId, price: 70, cost: 40, stock: 90 },
      { sku: 'STN004', barcode: null, name: 'Highlighter Set', category: groceryId, price: 140, cost: 85, stock: 50 },
      { sku: 'STN005', barcode: null, name: 'Scissors', category: groceryId, price: 120, cost: 70, stock: 40 },
      { sku: 'STN006', barcode: null, name: 'Tape Dispenser', category: groceryId, price: 160, cost: 95, stock: 35 },
      { sku: 'STN007', barcode: null, name: 'Glue Stick', category: groceryId, price: 60, cost: 35, stock: 95 },
      { sku: 'STN008', barcode: null, name: 'Paper Clips Box', category: groceryId, price: 50, cost: 25, stock: 120 },
      { sku: 'STN009', barcode: null, name: 'Marker Set', category: groceryId, price: 180, cost: 110, stock: 40 },
      { sku: 'STN010', barcode: null, name: 'Drawing Pad', category: groceryId, price: 220, cost: 130, stock: 25 },
      { sku: 'STN011', barcode: null, name: 'Ruler Plastic', category: groceryId, price: 40, cost: 20, stock: 150 },

      // Frozen
      { sku: 'FRZ001', barcode: null, name: 'Frozen Peas 500g', category: groceryId, price: 160, cost: 105, stock: 45 },
      { sku: 'FRZ002', barcode: null, name: 'Frozen Fries 1kg', category: groceryId, price: 350, cost: 230, stock: 30 },
      { sku: 'FRZ003', barcode: null, name: 'Chicken Nuggets 500g', category: groceryId, price: 480, cost: 320, stock: 25 },
      { sku: 'FRZ004', barcode: null, name: 'Ice Cream 1L', category: groceryId, price: 450, cost: 280, stock: 35 },
      { sku: 'FRZ005', barcode: null, name: 'Frozen Paratha 5pc', category: groceryId, price: 220, cost: 140, stock: 40 },
    ]

    for (const p of extraProducts) {
      insertProduct.run(p.sku, p.barcode, p.name, p.category, p.price, p.cost, p.stock)
    }
  },
}
