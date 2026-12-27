import type { BdDistrict } from './types';

/** All 64 districts of Bangladesh with approximate central coordinates. */
export const BD_DISTRICTS: BdDistrict[] = [
  // Dhaka Division (13)
  { id: 'dhaka', bn: 'ঢাকা', en: 'Dhaka', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { id: 'gazipur', bn: 'গাজীপুর', en: 'Gazipur', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.9999, lng: 90.4203 },
  { id: 'narayanganj', bn: 'নারায়ণগঞ্জ', en: 'Narayanganj', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.6238, lng: 90.5 },
  { id: 'tangail', bn: 'টাঙ্গাইল', en: 'Tangail', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 24.2513, lng: 89.9167 },
  { id: 'narsingdi', bn: 'নরসিংদী', en: 'Narsingdi', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.9322, lng: 90.7154 },
  { id: 'manikganj', bn: 'মানিকগঞ্জ', en: 'Manikganj', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.8617, lng: 90.0003 },
  { id: 'munshiganj', bn: 'মুন্সীগঞ্জ', en: 'Munshiganj', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.5422, lng: 90.5305 },
  { id: 'faridpur', bn: 'ফরিদপুর', en: 'Faridpur', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.6071, lng: 89.8429 },
  { id: 'gopalganj', bn: 'গোপালগঞ্জ', en: 'Gopalganj', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.0051, lng: 89.8266 },
  { id: 'madaripur', bn: 'মাদারীপুর', en: 'Madaripur', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.1641, lng: 90.1897 },
  { id: 'shariatpur', bn: 'শরীয়তপুর', en: 'Shariatpur', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.2423, lng: 90.4348 },
  { id: 'rajbari', bn: 'রাজবাড়ী', en: 'Rajbari', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 23.7574, lng: 89.6445 },
  { id: 'kishoreganj', bn: 'কিশোরগঞ্জ', en: 'Kishoreganj', divisionBn: 'ঢাকা', divisionEn: 'Dhaka', lat: 24.4449, lng: 90.7766 },

  // Chattogram Division (11)
  { id: 'chattogram', bn: 'চট্টগ্রাম', en: 'Chattogram', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { id: 'coxsbazar', bn: 'কক্সবাজার', en: "Cox's Bazar", divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 21.4272, lng: 92.0058 },
  { id: 'cumilla', bn: 'কুমিল্লা', en: 'Cumilla', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 23.4607, lng: 91.1809 },
  { id: 'feni', bn: 'ফেনী', en: 'Feni', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 23.0159, lng: 91.3976 },
  { id: 'noakhali', bn: 'নোয়াখালী', en: 'Noakhali', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 22.8696, lng: 91.0994 },
  { id: 'lakshmipur', bn: 'লক্ষ্মীপুর', en: 'Lakshmipur', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 22.9425, lng: 90.8412 },
  { id: 'brahmanbaria', bn: 'ব্রাহ্মণবাড়িয়া', en: 'Brahmanbaria', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 23.9571, lng: 91.1119 },
  { id: 'chandpur', bn: 'চাঁদপুর', en: 'Chandpur', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 23.2333, lng: 90.6712 },
  { id: 'rangamati', bn: 'রাঙ্গামাটি', en: 'Rangamati', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 22.7324, lng: 92.2985 },
  { id: 'bandarban', bn: 'বান্দরবান', en: 'Bandarban', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 22.1953, lng: 92.2184 },
  { id: 'khagrachhari', bn: 'খাগড়াছড়ি', en: 'Khagrachhari', divisionBn: 'চট্টগ্রাম', divisionEn: 'Chattogram', lat: 23.1193, lng: 91.9847 },

  // Rajshahi Division (8)
  { id: 'rajshahi', bn: 'রাজশাহী', en: 'Rajshahi', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { id: 'bogura', bn: 'বগুড়া', en: 'Bogura', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.8465, lng: 89.3776 },
  { id: 'pabna', bn: 'পাবনা', en: 'Pabna', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.0064, lng: 89.2372 },
  { id: 'sirajganj', bn: 'সিরাজগঞ্জ', en: 'Sirajganj', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.4534, lng: 89.7007 },
  { id: 'natore', bn: 'নাটোর', en: 'Natore', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.4206, lng: 89.0003 },
  { id: 'naogaon', bn: 'নওগাঁ', en: 'Naogaon', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.7936, lng: 88.9318 },
  { id: 'chapainawabganj', bn: 'চাঁপাইনবাবগঞ্জ', en: 'Chapainawabganj', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 24.5965, lng: 88.2775 },
  { id: 'joypurhat', bn: 'জয়পুরহাট', en: 'Joypurhat', divisionBn: 'রাজশাহী', divisionEn: 'Rajshahi', lat: 25.0968, lng: 89.0227 },

  // Khulna Division (10)
  { id: 'khulna', bn: 'খুলনা', en: 'Khulna', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { id: 'jashore', bn: 'যশোর', en: 'Jashore', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.1664, lng: 89.2081 },
  { id: 'satkhira', bn: 'সাতক্ষীরা', en: 'Satkhira', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 22.7185, lng: 89.0705 },
  { id: 'bagerhat', bn: 'বাগেরহাট', en: 'Bagerhat', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 22.6516, lng: 89.7859 },
  { id: 'kushtia', bn: 'কুষ্টিয়া', en: 'Kushtia', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.9013, lng: 89.1205 },
  { id: 'jhenaidah', bn: 'ঝিনাইদহ', en: 'Jhenaidah', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.5448, lng: 89.1539 },
  { id: 'magura', bn: 'মাগুরা', en: 'Magura', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.4873, lng: 89.4199 },
  { id: 'narail', bn: 'নড়াইল', en: 'Narail', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.1725, lng: 89.5127 },
  { id: 'chuadanga', bn: 'চুয়াডাঙ্গা', en: 'Chuadanga', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.6402, lng: 88.8418 },
  { id: 'meherpur', bn: 'মেহেরপুর', en: 'Meherpur', divisionBn: 'খুলনা', divisionEn: 'Khulna', lat: 23.7622, lng: 88.6318 },

  // Barishal Division (6)
  { id: 'barishal', bn: 'বরিশাল', en: 'Barishal', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.701, lng: 90.3535 },
  { id: 'bhola', bn: 'ভোলা', en: 'Bhola', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.6859, lng: 90.6482 },
  { id: 'patuakhali', bn: 'পটুয়াখালী', en: 'Patuakhali', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.3596, lng: 90.3299 },
  { id: 'barguna', bn: 'বরগুনা', en: 'Barguna', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.1592, lng: 90.1256 },
  { id: 'jhalokati', bn: 'ঝালকাঠি', en: 'Jhalokati', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.6406, lng: 90.1987 },
  { id: 'pirojpur', bn: 'পিরোজপুর', en: 'Pirojpur', divisionBn: 'বরিশাল', divisionEn: 'Barishal', lat: 22.5841, lng: 89.972 },

  // Sylhet Division (4)
  { id: 'sylhet', bn: 'সিলেট', en: 'Sylhet', divisionBn: 'সিলেট', divisionEn: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { id: 'moulvibazar', bn: 'মৌলভীবাজার', en: 'Moulvibazar', divisionBn: 'সিলেট', divisionEn: 'Sylhet', lat: 24.4829, lng: 91.7774 },
  { id: 'habiganj', bn: 'হবিগঞ্জ', en: 'Habiganj', divisionBn: 'সিলেট', divisionEn: 'Sylhet', lat: 24.3749, lng: 91.4155 },
  { id: 'sunamganj', bn: 'সুনামগঞ্জ', en: 'Sunamganj', divisionBn: 'সিলেট', divisionEn: 'Sylhet', lat: 25.0658, lng: 91.395 },

  // Rangpur Division (8)
  { id: 'rangpur', bn: 'রংপুর', en: 'Rangpur', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { id: 'dinajpur', bn: 'দিনাজপুর', en: 'Dinajpur', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.6217, lng: 88.6355 },
  { id: 'gaibandha', bn: 'গাইবান্ধা', en: 'Gaibandha', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.3288, lng: 89.5281 },
  { id: 'kurigram', bn: 'কুড়িগ্রাম', en: 'Kurigram', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.8054, lng: 89.6362 },
  { id: 'lalmonirhat', bn: 'লালমনিরহাট', en: 'Lalmonirhat', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.9172, lng: 89.4459 },
  { id: 'nilphamari', bn: 'নীলফামারী', en: 'Nilphamari', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 25.9318, lng: 88.856 },
  { id: 'panchagarh', bn: 'পঞ্চগড়', en: 'Panchagarh', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 26.3411, lng: 88.5542 },
  { id: 'thakurgaon', bn: 'ঠাকুরগাঁও', en: 'Thakurgaon', divisionBn: 'রংপুর', divisionEn: 'Rangpur', lat: 26.0337, lng: 88.4617 },

  // Mymensingh Division (4)
  { id: 'mymensingh', bn: 'ময়মনসিংহ', en: 'Mymensingh', divisionBn: 'ময়মনসিংহ', divisionEn: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
  { id: 'jamalpur', bn: 'জামালপুর', en: 'Jamalpur', divisionBn: 'ময়মনসিংহ', divisionEn: 'Mymensingh', lat: 24.9375, lng: 89.9378 },
  { id: 'netrokona', bn: 'নেত্রকোণা', en: 'Netrokona', divisionBn: 'ময়মনসিংহ', divisionEn: 'Mymensingh', lat: 24.871, lng: 90.7277 },
  { id: 'sherpur', bn: 'শেরপুর', en: 'Sherpur', divisionBn: 'ময়মনসিংহ', divisionEn: 'Mymensingh', lat: 25.0205, lng: 90.0153 },
];

export function findDistrictById(id: string): BdDistrict {
  return BD_DISTRICTS.find((d) => d.id === id) ?? BD_DISTRICTS[0];
}

export function findNearestDistrict(lat: number, lng: number): BdDistrict {
  let best = BD_DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of BD_DISTRICTS) {
    const dLat = d.lat - lat;
    const dLng = d.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}
