import { faker } from "@faker-js/faker";

faker.seed(42);

const types = ["ram", "disk", "cpu", "gpu"]  as const;
const names = {
  cpu: [
    "Ryzen 9 7900X",
    "Core Ultra 7",
    "Ryzen 7 8700G",
    "Core i9-14900K",
  ],
  gpu: [
    "GeForce RTX 5070",
    "GeForce RTX 5080",
    "Radeon RX 8800 XT",
    "Intel Arc B770",
  ],
  ram: [
    "Kingston Fury Beast",
    "Corsair Vengeance",
    "G.Skill Trident Z",
    "Patriot Viper",
  ],
  disk: [
    "Samsung 990 Pro",
    "Crucial T700",
    "WD Black SN850X",
    "Lexar NM790",
  ],
};
const sizes = {
  cpu: ["6C/12T", "8C/16T", "12C/24T", "16C/32T"],
  gpu: ["8 GB GDDR6", "12 GB GDDR6X", "16 GB GDDR7"],
  ram: ["16 GB DDR5", "32 GB DDR5", "64 GB DDR5"],
  disk: ["1 TB", "2 TB", "4 TB"],
};

const products = [];
for (let id = 1; id <= 100; id++) {
  const type = types[id % 4];
  const name =
    faker.helpers.arrayElement(names[type]) +
    " " +
    faker.helpers.arrayElement(sizes[type]);

  products.push({
    id,
    code: faker.string.alphanumeric(10).toUpperCase(),
    name,
    type,
    price: faker.number.int({ min: 19900, max: 799900 }),
    amount: faker.number.int({ min: 0, max: 50 }),
    description: `${faker.helpers.arrayElement([
            "Doskonały wybór do codziennego użytkowania.",
            "Model zoptymalizowany pod wymagające aplikacje.",
            "Komponent do wydajnych komputerów gamingowych.",
    ])}`,
    date: faker.date
      .between({ from: "2026-01-01T00:00:00Z", to: "2026-10-01T00:00:00Z" })
      .toISOString(),
    image: `/images/products/${type}.webp`,
  });
}

console.log(JSON.stringify(products, null, 2));
