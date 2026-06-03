// frontend/src/config/crops.ts

export interface CropInfo {
  name: string;
  image: string;
  category: 'vegetable' | 'fruit' | 'grain' | 'spice' | 'legume' | 'other';
}

export const CROP_DATA: Record<string, CropInfo> = {
  "Lotus Roots": {
    name: "Lotus Roots",
    image: "https://marketstall.lk/images/products/89_main_1749543563.webp?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Kohila": {
    name: "Kohila",
    image: "https://specialtyproduce.com/sppics/23841.png?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Kiriala": {
    name: "Kiriala",
    image: "https://cdn.lakpura.com/images/LK94006854-01-E.JPG?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Manioc": {
    name: "Manioc",
    image: "https://ewriebutfvdhcjkx.,dsvobiev",
    category: "vegetable"
  },
  "Sweet Potato": {
    name: "Sweet Potato",
    image: "https://cdn.pixabay.com/photo/2016/08/23/17/12/sweet-potato-1615024_1280.jpg?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Onion Leaves": {
    name: "Onion Leaves",
    image: "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Mukunuwenna": {
    name: "Mukunuwenna",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f2771?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Lettuce": {
    name: "Lettuce",
    image: "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Curry Leaves": {
    name: "Curry Leaves",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "spice"
  },
  "Athugowa": {
    name: "Athugowa",
    image: "https://images.unsplash.com/photo-1597362915423-0f54b2fcce2b?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Water Spinach": {
    name: "Water Spinach",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f2771?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Corns": {
    name: "Corns",
    image: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&h=300&fit=crop",
    category: "grain"
  },
  "Tamarind": {
    name: "Tamarind",
    image: "https://images.unsplash.com/photo-1601312075095-f2e564740333?w=400&h=300&fit=crop",
    category: "spice"
  },
  "Sesame": {
    name: "Sesame",
    image: "https://images.unsplash.com/photo-1599970121080-3557fe62a3ca?w=400&h=300&fit=crop",
    category: "grain"
  },
  "Green Gram": {
    name: "Green Gram",
    image: "https://images.unsplash.com/photo-1587411768628-0a47e0a8f952?w=400&h=300&fit=crop",
    category: "legume"
  },
  "Cowpea": {
    name: "Cowpea",
    image: "https://images.unsplash.com/photo-1587411768628-0a47e0a8f952?w=400&h=300&fit=crop",
    category: "legume"
  },
  "Gram": {
    name: "Gram",
    image: "https://images.unsplash.com/photo-1587411768628-0a47e0a8f952?w=400&h=300&fit=crop",
    category: "legume"
  },
  "King Coconut": {
    name: "King Coconut",
    image: "https://images.unsplash.com/photo-1545239351-ef34f69b1e4c?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Indian Bael": {
    name: "Indian Bael",
    image: "shdgs",
    category: "fruit"
  },
  "Gooseberry": {
    name: "Gooseberry",
    image: "https://images.unsplash.com/photo-1596363505729-4998a1c72e6c?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Mango - Other": {
    name: "Mango",
    image: "https://images.unsplash.com/photo-1553279738-88047116426f?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Mango - TJC": {
    name: "Mango - TJC",
    image: "https://images.unsplash.com/photo-1553279738-88047116426f?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Mango - Malu": {
    name: "Mango - Malu",
    image: "https://images.unsplash.com/photo-1553279738-88047116426f?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Red Banana": {
    name: "Red Banana",
    image: "https://images.unsplash.com/phohhjkjkto-1528825871115-3581a5387919?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Banana - Kolikuttu": {
    name: "Banana - Kolikuttu",
    image: "https://cdn.pixabay.com/photo/2014/04/16/09/58/banana-325461_1280.jpg?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Nai Miris": {
    name: "Nai Miris",
    image: "https://images.sdfgfnsplash.com/photo-1583623025817-d180a2221d0a?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Green Chillies": {
    name: "Green Chillies",
    image: "https://images.unsplasfgdgdf.com/photo-1583623025817-d180a2221d0a?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Capsicum": {
    name: "Capsicum",
    image: "https://images.unsplash.com/photo-1563565375-f3fdf5dbc240?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Chaw Chaw": {
    name: "Chaw Chaw",
    image: "https://images.unsplarfeygftsuysh.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Ambarella": {
    name: "Ambarella",
    image: "https://images.unsplash.com/photo-1601312075095-f2e564740333?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Plantain Flower": {
    name: "Plantain Flower",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Ash Plantain": {
    name: "Ash Plantain",
    image: "https://images.unspdsfdgfhgjhkjlkhjhlash.com/photo-1528825871115-3581a5387919?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Drumsticks": {
    name: "Drumsticks",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Yard - Long Beans": {
    name: "Yard Long Beans",
    image: "https://images.unsplashsdggss.com/photo-1567225557594-88d73e55f2cb?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Winged Bean": {
    name: "Winged Bean",
    image: "https://images.unsplasdbhdhsh.com/photo-1567225557594-88d73e55f2cb?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Eggplant": {
    name: "Eggplant",
    image: "https://images.unsplash.com/photo-1557925923-336613d71539?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Thai Eggplant": {
    name: "Thai Eggplant",
    image: "https://images.unsplash.com/photo-1557925923-336613d71539?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Thibbatu": {
    name: "Thibbatu",
    image: "https://images.unsplash.com/photo-1557925923-336613d71539?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Butternut Squash": {
    name: "Butternut Squash",
    image: "https://images.unsplash.com/photo-157gsydhisu5429198097-0414ec08e8cd?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Thumbakarawila": {
    name: "Thumbakarawila",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Cooking Melon": {
    name: "Cooking Melon",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e773a18?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Nnolkhol": {
    name: "Nnolkhol",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Dry Chillies": {
    name: "Dry Chillies",
    image: "https://images.unsplasdvfgfghkjmgfbdh.com/photo-1583623025817-d180a2221d0a?w=400&h=300&fit=crop",
    category: "spice"
  },
  "Garlic": {
    name: "Garlic",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Coconut": {
    name: "Coconut",
    image: "https://images.unsplash.com/photo-1545239351-ef34f69b1e4c?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Peanuts": {
    name: "Peanuts",
    image: "https://images.unsplash.com/photo-1599970121080-3557fe62a3ca?w=400&h=300&fit=crop",
    category: "legume"
  },
  "Passion": {
    name: "Passion Fruit",
    image: "https://images.unsplashfghjkhjghfdsa.com/photo-1528825871115-3581a5387919?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Mango - Karatha Kolomban": {
    name: "Mango - Karatha Kolomban",
    image: "https://images.unsplash.com/photo-1553279738-88047116426f?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Banana - Abul": {
    name: "Banana - Abul",
    image: "https://cdn.pixabay.com/photo/2015/11/05/23/08/banana-1025109_1280.jpg?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Banana - Sini": {
    name: "Banana - Sini",
    image: "https://images.unsplash.com/photo-1528825871115-3581a5387919?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Banana - Ambun": {
    name: "Banana - Ambun",
    image: "https://images.unsplash.com/photo-1528825871115-3581a5387919?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Woodapple": {
    name: "Woodapple",
    image: "https://images.unsplash.com/photo-1601312075095-f2e564740333?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Pineapple": {
    name: "Pineapple",
    image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Soursop": {
    name: "Soursop",
    image: "https://images.unsplash.com/photo-1601312075095-f2e564740333?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Papaya": {
    name: "Papaya",
    image: "https://images.unsplash.com/photo-1617112838798-bac04035e06d?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Watermelon": {
    name: "Watermelon",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e773a18?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Guava": {
    name: "Guava",
    image: "https://images.unsplash.com/photo-1617112838798-bac04035e06d?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Avacado": {
    name: "Avocado",
    image: "https://images.unsplash.com/photo-1523049673856-42848f1181db?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Gotukola": {
    name: "Gotukola",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f2771?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Red Onion": {
    name: "Red Onion",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Jack Fruit": {
    name: "Jack Fruit",
    image: "https://cdn.pixabay.com/photo/2023/12/07/21/16/jackfruit-8436356_1280.jpg?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Turmeric": {
    name: "Turmeric",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "spice"
  },
  "Cauliflower": {
    name: "Cauliflower",
    image: "https://images.unsplash.com/photo-1566385101042-1a0aa0c1657c?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Ginger": {
    name: "Ginger",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "spice"
  },
  "Lime": {
    name: "Lime",
    image: "https://cdn.pixabay.com/photo/2018/12/06/18/17/lime-3860300_1280.jpg?w=400&h=300&fit=crop",
    category: "fruit"
  },
  "Brinjal": {
    name: "Brinjal",
    image: "https://images.unsplash.com/photo-1557925923-336613d71539?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Pumpkin": {
    name: "Pumpkin",
    image: "https://images.unsertghjkl;;kljhggplash.com/photo-1575429198097-0414ec08e8cd?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Bitter Gourd": {
    name: "Bitter Gourd",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Snake Gourd": {
    name: "Snake Gourd",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Lady's Fingers": {
    name: "Lady's Fingers",
    image: "https://images.unspfghjkkljhgglash.com/photo-1567225557594-88d73e55f2cb?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Ridge Gourd": {
    name: "Ridge Gourd",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Potato": {
    name: "Potato",
    image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Cucumber": {
    name: "Cucumber",
    image: "https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Radish": {
    name: "Radish",
    image: "https://images.unsplashghtjyhgfd.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Beet Root": {
    name: "Beet Root",
    image: "https://images.unsplash.com/photo-1596456930735-36b4a4b974c4?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Carrot": {
    name: "Carrot",
    image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Leeks": {
    name: "Leeks",
    image: "https://images.unsplash.com/photo-1615485290382-4e2960242d2d?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Tomato": {
    name: "Tomato",
    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Beans": {
    name: "Beans",
    image: "https://images.unsplash.com/photo-1567225557594-88d73e55f2cb?w=400&h=300&fit=crop",
    category: "vegetable"
  },
  "Cabbage": {
    name: "Cabbage",
    image: "https://images.unsplash.com/photo-1551623254-5c6f886fac3f?w=400&h=300&fit=crop",
    category: "vegetable"
  }
};

export const CROP_LIST = Object.keys(CROP_DATA);

export type CropName = string;

export const isValidCrop = (crop: string): crop is CropName => {
  return CROP_LIST.includes(crop as CropName);
};

export const getSortedCrops = () => {
  return [...CROP_LIST].sort((a, b) => a.localeCompare(b));
};

export const getCropImage = (cropName: string): string => {
  return CROP_DATA[cropName]?.image || "https://images.unsplash.com/photo-151897fdgfhghjkhjg7676601-b53f82aba655?w=400&h=300&fit=crop";
};

export const getCropCategory = (cropName: string): string => {
  return CROP_DATA[cropName]?.category || "other";
};