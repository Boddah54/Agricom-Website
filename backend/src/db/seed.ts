import bcrypt from 'bcryptjs';
import { execute, queryOne, withTransaction } from './database.js';

interface InitialSupplier {
  name: string;
  category: string;
  description: string;
  websiteUrl: string;
  accentColor: string;
}

const INITIAL_SETTINGS: Record<string, string> = {
  whatsapp_number: '74 9 9905-4798',
  whatsapp_default_message:
    'Olá! Acessei o site da Agricom Produtos Agrícolas e gostaria de falar com a equipe comercial.',
  instagram_url: 'https://www.instagram.com/',
  instagram_handle: '@agricomprodutosagricolas',
  commercial_email: 'contato@agricom.com.br',
  store_hours_irece: 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00',
  store_hours_petrolina: 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00',
};

const INITIAL_SUPPLIERS: InitialSupplier[] = [
  {
    name: 'Vilmorin Mikado',
    category: 'Sementes',
    description:
      'Genética internacional de alta performance para hortaliças, cebola, cenoura e tomate em sistemas tecnificados.',
    websiteUrl: 'https://www.vilmorinmikado.com.br',
    accentColor: '#1B7A43',
  },
  {
    name: 'Takii Seeds',
    category: 'Sementes',
    description:
      'Híbridos de referência em produtividade, uniformidade de bulbo e resistência para o semiárido irrigado.',
    websiteUrl: 'https://www.takii.com.br',
    accentColor: '#166534',
  },
  {
    name: 'Piratuba Fértil',
    category: 'Nutrição & Fertilizantes',
    description:
      'Soluções em fertilizantes especiais e nutrição equilibrada para máximo pegamento e padrão comercial.',
    websiteUrl: '',
    accentColor: '#0F766E',
  },
  {
    name: 'Prime Agro',
    category: 'Nutrição & Especialidades',
    description:
      'Tecnologia nutricional voltada ao enraizamento, fisiologia vegetal e resposta rápida em campo.',
    websiteUrl: 'https://primeagro.com.br',
    accentColor: '#1D4ED8',
  },
  {
    name: 'Tessenderlo Kerley (Fértio)',
    category: 'Nutrição & Fertilizantes',
    description:
      'Fertilizantes líquidos de alta eficiência para fertirrigação em gotejamento e manejo de solos exigentes.',
    websiteUrl: 'https://www.tkinet.com',
    accentColor: '#0369A1',
  },
  {
    name: 'Hortivale',
    category: 'Sementes',
    description:
      'Variedades adaptadas às condições climáticas do Nordeste brasileiro com estabilidade de colheita.',
    websiteUrl: 'https://www.hortivale.com.br',
    accentColor: '#15803D',
  },
  {
    name: 'Satis',
    category: 'Nutrição & Especialidades',
    description:
      'Linha completa de bioestimulantes, micronutrientes e condicionadores para alto teto produtivo.',
    websiteUrl: 'https://www.satis.com.br',
    accentColor: '#B45309',
  },
  {
    name: 'Koppert',
    category: 'Biológicos & Manejo',
    description:
      'Líder global em controle biológico e polinização natural para manejo integrado sustentável.',
    websiteUrl: 'https://www.koppert.com.br',
    accentColor: '#2563EB',
  },
  {
    name: 'Baic',
    category: 'Proteção & Especialidades',
    description:
      'Defensivos e formulações modernas para proteção estratégica contra pragas e doenças da lavoura.',
    websiteUrl: '',
    accentColor: '#374151',
  },
  {
    name: 'Inquima',
    category: 'Nutrição & Adjuvantes',
    description:
      'Adjuvantes, tecnologia de aplicação e fertilizantes foliares para maior eficiência das pulverizações.',
    websiteUrl: 'https://www.inquima.com.br',
    accentColor: '#047857',
  },
  {
    name: 'ZBiotec',
    category: 'Biológicos & Biotecnologia',
    description:
      'Biotecnologia aplicada ao solo e à sanidade radicular para ciclos mais vigorosos e produtivos.',
    websiteUrl: '',
    accentColor: '#0E7490',
  },
  {
    name: 'Agrocinco',
    category: 'Sementes',
    description:
      'Sementes profissionais selecionadas para horticultura intensiva com foco em pós-colheita.',
    websiteUrl: 'https://www.agrocinco.com.br',
    accentColor: '#16A34A',
  },
  {
    name: 'Horticeres',
    category: 'Sementes',
    description:
      'Portfólio tradicional de sementes hortícolas com excelente adaptação em Irecê e no Vale do São Francisco.',
    websiteUrl: 'https://www.horticeres.com.br',
    accentColor: '#059669',
  },
  {
    name: 'Solution Agroscience',
    category: 'Proteção & Especialidades',
    description:
      'Soluções agronômicas direcionadas à proteção de cultivos de alto valor agregado.',
    websiteUrl: '',
    accentColor: '#4F46E5',
  },
  {
    name: 'Rivulis',
    category: 'Irrigação',
    description:
      'Sistemas de microirrigação por gotejamento e aspersão de precisão para economia de água e energia.',
    websiteUrl: 'https://www.rivulis.com',
    accentColor: '#0284C7',
  },
];

interface InitialRegion {
  slug: string;
  name: string;
  shortName: string;
  state: string;
  sourceLabel: string;
  sourceUrl: string;
  fallbackUrl: string;
  parserType: 'ceasajuazeiro' | 'prohort_ceasa' | 'irece_noticias' | 'agrolink_localidade' | 'generic_html' | 'manual';
  fallbackParserType: 'ceasajuazeiro' | 'prohort_ceasa' | 'irece_noticias' | 'agrolink_localidade' | 'generic_html' | 'manual';
  displayOrder: number;
}

const INITIAL_QUOTE_REGIONS: InitialRegion[] = [
  {
    slug: 'irece',
    name: 'Irecê - BA',
    shortName: 'Irecê',
    state: 'BA',
    sourceLabel: 'Irecê Notícias — Mercado de Irecê (BA)',
    sourceUrl: 'https://www.irecenoticias.com.br/cotacoes/',
    fallbackUrl: 'https://www.agrolink.com.br/cotacoes/ba/irece/',
    parserType: 'irece_noticias',
    fallbackParserType: 'agrolink_localidade',
    displayOrder: 1,
  },
  {
    slug: 'vale_sf',
    name: 'Vale do São Francisco - BA/PE',
    shortName: 'Vale S. Francisco',
    state: 'BA/PE',
    sourceLabel: 'Mercado do Produtor de Juazeiro (AMA-BA)',
    sourceUrl: 'https://ceasajuazeiro.com.br/?tela=cotacoes',
    fallbackUrl: 'https://calculadorarural.com.br/ceasa/amaba-juazeiro',
    parserType: 'ceasajuazeiro',
    fallbackParserType: 'prohort_ceasa',
    displayOrder: 2,
  },
  {
    slug: 'cristalina',
    name: 'Cristalina - GO',
    shortName: 'Cristalina',
    state: 'GO',
    sourceLabel: 'CEASA-GO Goiânia (CONAB PROHORT — Polo Cristalina)',
    sourceUrl: 'https://calculadorarural.com.br/ceasa/ceasago-goiania',
    fallbackUrl: '',
    parserType: 'prohort_ceasa',
    fallbackParserType: 'manual',
    displayOrder: 3,
  },
  {
    slug: 'triangulo_mg',
    name: 'Triângulo Mineiro - MG',
    shortName: 'Triângulo MG',
    state: 'MG',
    sourceLabel: 'CeasaMinas Uberlândia (CONAB PROHORT)',
    sourceUrl: 'https://calculadorarural.com.br/ceasa/ceasaminas-uberlandia',
    fallbackUrl: 'https://calculadorarural.com.br/ceasa/ceasaminas-uberaba',
    parserType: 'prohort_ceasa',
    fallbackParserType: 'prohort_ceasa',
    displayOrder: 4,
  },
  {
    slug: 'salvador',
    name: 'Salvador (CEASA) - BA',
    shortName: 'Salvador (CEASA)',
    state: 'BA',
    sourceLabel: 'CEASA-BA Salvador (SDE / CONAB PROHORT)',
    sourceUrl: 'https://calculadorarural.com.br/ceasa/ceasaba-salvador',
    fallbackUrl: 'https://ceasajuazeiro.com.br/?tela=cotacoes',
    parserType: 'prohort_ceasa',
    fallbackParserType: 'ceasajuazeiro',
    displayOrder: 5,
  },
  {
    slug: 'paulo_afonso',
    name: 'Paulo Afonso - BA',
    shortName: 'Paulo Afonso',
    state: 'BA',
    sourceLabel: 'CEASA-BA Paulo Afonso / Ref. AMA Juazeiro (PROHORT)',
    sourceUrl: 'https://calculadorarural.com.br/ceasa/ceasaba-paulo-afonso',
    fallbackUrl: 'https://ceasajuazeiro.com.br/?tela=cotacoes',
    parserType: 'prohort_ceasa',
    fallbackParserType: 'ceasajuazeiro',
    displayOrder: 6,
  },
];

interface InitialQuote {
  region: string;
  cropSlug: string;
  cropName: string;
  unit: string;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  variationPct: number;
  trend: 'up' | 'down' | 'stable';
  notes: string;
}

const INITIAL_QUOTES: InitialQuote[] = [
  // Praça Irecê - BA (Ref. Agrolink Praça de Irecê + comp. AMA Juazeiro)
  {
    region: 'irece',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 90.0,
    avgPrice: 127.0,
    maxPrice: 130.0,
    variationPct: -1.4,
    trend: 'down',
    notes: 'Cebola Amarela Tipo 2/3/4 e Nacional — Praça Irecê (BA).',
  },
  {
    region: 'irece',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 117.5,
    avgPrice: 117.5,
    maxPrice: 117.5,
    variationPct: 11.9,
    trend: 'up',
    notes: 'Cebola Roxa Tipo 3 Beneficiador — Praça Irecê (BA).',
  },
  {
    region: 'irece',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Caixa 20 kg',
    minPrice: 60.0,
    avgPrice: 60.0,
    maxPrice: 60.0,
    variationPct: 9.1,
    trend: 'up',
    notes: 'Cenoura Cx 20Kg — Praça Irecê (BA).',
  },
  {
    region: 'irece',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Saca 20 kg',
    minPrice: 70.0,
    avgPrice: 70.0,
    maxPrice: 70.0,
    variationPct: 27.3,
    trend: 'up',
    notes: 'Beterraba Comum Sc 20Kg — Praça Irecê (BA).',
  },
  {
    region: 'irece',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Caixa 15 kg',
    minPrice: 36.0,
    avgPrice: 44.0,
    maxPrice: 52.0,
    variationPct: 1.8,
    trend: 'up',
    notes: 'Referência Formoso/Havaí padrão comercial.',
  },
  {
    region: 'irece',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Caixa 13 kg',
    minPrice: 34.0,
    avgPrice: 39.0,
    maxPrice: 45.0,
    variationPct: 0.5,
    trend: 'stable',
    notes: 'Melão amarelo tipo produtor.',
  },
  {
    region: 'irece',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 22 kg',
    minPrice: 95.0,
    avgPrice: 118.0,
    maxPrice: 138.0,
    variationPct: 3.2,
    trend: 'up',
    notes: 'Forte valorização para frutos firmes de 1ª.',
  },

  // Praça Vale do São Francisco - BA/PE
  {
    region: 'vale_sf',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 105.0,
    avgPrice: 112.5,
    maxPrice: 120.0,
    variationPct: -9.4,
    trend: 'down',
    notes: 'Mercado do Produtor de Juazeiro (AMA-BA).',
  },
  {
    region: 'vale_sf',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 100.0,
    avgPrice: 105.0,
    maxPrice: 110.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Mercado do Produtor de Juazeiro (AMA-BA).',
  },
  {
    region: 'vale_sf',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Saca 20 kg',
    minPrice: 70.0,
    avgPrice: 75.0,
    maxPrice: 80.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Comercialização estável no entreposto.',
  },
  {
    region: 'vale_sf',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Saca 20 kg',
    minPrice: 75.0,
    avgPrice: 82.5,
    maxPrice: 90.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Volume regular nas bancas atacadistas.',
  },
  {
    region: 'vale_sf',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Caixa 20 kg',
    minPrice: 35.0,
    avgPrice: 37.5,
    maxPrice: 40.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Mamão Formosa no Vale do São Francisco.',
  },
  {
    region: 'vale_sf',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Kg (1 kg)',
    minPrice: 2.0,
    avgPrice: 2.0,
    maxPrice: 2.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Melão Amarelo padrão atacado regional.',
  },
  {
    region: 'vale_sf',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 26 kg',
    minPrice: 140.0,
    avgPrice: 156.67,
    maxPrice: 170.0,
    variationPct: 27.0,
    trend: 'up',
    notes: 'Tomate 1ª no Mercado do Produtor de Juazeiro.',
  },

  // Cristalina - GO (Ref. CEASA-GO)
  {
    region: 'cristalina',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 150.0,
    avgPrice: 160.0,
    maxPrice: 180.0,
    variationPct: 6.7,
    trend: 'up',
    notes: 'Cebola Nacional Classe 1 (Ref. CEASA-GO).',
  },
  {
    region: 'cristalina',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 140.0,
    avgPrice: 155.0,
    maxPrice: 175.0,
    variationPct: 4.5,
    trend: 'up',
    notes: 'Referência atacado Goiás / Entorno DF.',
  },
  {
    region: 'cristalina',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Caixa 21 kg',
    minPrice: 50.0,
    avgPrice: 60.0,
    maxPrice: 70.0,
    variationPct: 50.5,
    trend: 'up',
    notes: 'Polo Cristalina — Classe 1 (CEASA-GO).',
  },
  {
    region: 'cristalina',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Caixa 20 kg',
    minPrice: 80.0,
    avgPrice: 90.0,
    maxPrice: 110.0,
    variationPct: -18.2,
    trend: 'down',
    notes: 'Beterraba Classe 1 (CEASA-GO).',
  },
  {
    region: 'cristalina',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Caixa 20 kg',
    minPrice: 80.0,
    avgPrice: 80.0,
    maxPrice: 90.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Mamão Formosa Classe 1 (CEASA-GO).',
  },
  {
    region: 'cristalina',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Caixa 14 kg',
    minPrice: 75.0,
    avgPrice: 85.0,
    maxPrice: 90.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Melão Amarelo Tipo 06 (CEASA-GO).',
  },
  {
    region: 'cristalina',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 22 kg',
    minPrice: 230.0,
    avgPrice: 250.0,
    maxPrice: 300.0,
    variationPct: 4.1,
    trend: 'up',
    notes: 'Tomate Longa Vida Classe 1 (CEASA-GO).',
  },

  // Triângulo Mineiro - MG (Ref. CeasaMinas Uberlândia)
  {
    region: 'triangulo_mg',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 160.0,
    avgPrice: 170.0,
    maxPrice: 180.0,
    variationPct: 18.4,
    trend: 'up',
    notes: 'Cebola Amarela Mineira (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 185.0,
    avgPrice: 185.0,
    maxPrice: 185.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Cebola Roxa Mineira (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Caixa 20 kg',
    minPrice: 60.0,
    avgPrice: 65.0,
    maxPrice: 70.0,
    variationPct: 42.9,
    trend: 'up',
    notes: 'Cenoura Extra A (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Saca 20 kg',
    minPrice: 110.0,
    avgPrice: 110.0,
    maxPrice: 120.0,
    variationPct: -14.3,
    trend: 'down',
    notes: 'Beterraba Extra sem folhas (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Caixa 18 kg',
    minPrice: 69.0,
    avgPrice: 70.0,
    maxPrice: 80.0,
    variationPct: -17.6,
    trend: 'down',
    notes: 'Mamão Formosa Extra (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Caixa 13 kg',
    minPrice: 65.0,
    avgPrice: 65.0,
    maxPrice: 65.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Melão Amarelo Tipo 06 (CeasaMinas Uberlândia).',
  },
  {
    region: 'triangulo_mg',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 22 kg',
    minPrice: 200.0,
    avgPrice: 220.0,
    maxPrice: 300.0,
    variationPct: 25.0,
    trend: 'up',
    notes: 'Tomate Longa Vida / Santa Cruz Extra A (Uberlândia).',
  },

  // Salvador (CEASA) - BA
  {
    region: 'salvador',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 130.0,
    avgPrice: 130.0,
    maxPrice: 130.0,
    variationPct: -7.1,
    trend: 'down',
    notes: 'Cebola Pera (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 100.0,
    avgPrice: 100.0,
    maxPrice: 110.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Cebola Roxa (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Saca 20 kg',
    minPrice: 70.0,
    avgPrice: 70.0,
    maxPrice: 75.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Cenoura Especial/Extra (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Saca 20 kg',
    minPrice: 90.0,
    avgPrice: 90.0,
    maxPrice: 95.0,
    variationPct: 20.0,
    trend: 'up',
    notes: 'Beterraba (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Kg',
    minPrice: 4.5,
    avgPrice: 4.5,
    maxPrice: 4.5,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Mamão Formosa por kg (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Kg',
    minPrice: 2.5,
    avgPrice: 2.8,
    maxPrice: 3.0,
    variationPct: -6.7,
    trend: 'down',
    notes: 'Melão Amarelo por kg (CEASA-BA Salvador).',
  },
  {
    region: 'salvador',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 20/22 kg',
    minPrice: 180.0,
    avgPrice: 220.0,
    maxPrice: 220.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Tomate Primeira/Extra (CEASA-BA Salvador).',
  },

  // Paulo Afonso - BA
  {
    region: 'paulo_afonso',
    cropSlug: 'cebola-branca',
    cropName: 'Cebola Branca',
    unit: 'Saca 20 kg',
    minPrice: 105.0,
    avgPrice: 112.5,
    maxPrice: 120.0,
    variationPct: -9.4,
    trend: 'down',
    notes: 'Referência regional CEASA Paulo Afonso / AMA Juazeiro.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'cebola-roxa',
    cropName: 'Cebola Roxa',
    unit: 'Saca 20 kg',
    minPrice: 100.0,
    avgPrice: 105.0,
    maxPrice: 110.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Referência regional São Francisco / Paulo Afonso.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'cenoura',
    cropName: 'Cenoura',
    unit: 'Saca 20 kg',
    minPrice: 70.0,
    avgPrice: 75.0,
    maxPrice: 80.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Atacado regional Paulo Afonso - BA.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'beterraba',
    cropName: 'Beterraba',
    unit: 'Saca 20 kg',
    minPrice: 75.0,
    avgPrice: 82.5,
    maxPrice: 90.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Atacado regional Paulo Afonso - BA.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'mamao',
    cropName: 'Mamão',
    unit: 'Caixa 20 kg',
    minPrice: 35.0,
    avgPrice: 37.5,
    maxPrice: 40.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Mamão Formosa — abastecimento regional São Francisco.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'melao',
    cropName: 'Melão',
    unit: 'Kg (1 kg)',
    minPrice: 2.0,
    avgPrice: 2.0,
    maxPrice: 2.0,
    variationPct: 0.0,
    trend: 'stable',
    notes: 'Melão Amarelo — abastecimento regional São Francisco.',
  },
  {
    region: 'paulo_afonso',
    cropSlug: 'tomate',
    cropName: 'Tomate',
    unit: 'Caixa 26 kg',
    minPrice: 140.0,
    avgPrice: 156.67,
    maxPrice: 170.0,
    variationPct: 27.0,
    trend: 'up',
    notes: 'Tomate 1ª — referência regional Paulo Afonso / Juazeiro.',
  },
];

interface BaseCropSpec {
  cropSlug: string;
  cropName: string;
  unit: string;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  notes: string;
}

const BASE_CROPS_20: BaseCropSpec[] = [
  { cropSlug: 'cebola-branca', cropName: 'Cebola Branca', unit: 'Saca 20 kg', minPrice: 80, avgPrice: 100, maxPrice: 110, notes: 'Referência atacado regional.' },
  { cropSlug: 'cebola-roxa', cropName: 'Cebola Roxa', unit: 'Saca 20 kg', minPrice: 60, avgPrice: 80, maxPrice: 95, notes: 'Referência atacado regional.' },
  { cropSlug: 'cenoura', cropName: 'Cenoura', unit: 'Saca 20 kg', minPrice: 65, avgPrice: 70, maxPrice: 75, notes: 'Referência atacado regional.' },
  { cropSlug: 'beterraba', cropName: 'Beterraba', unit: 'Saca 20 kg', minPrice: 40, avgPrice: 55, maxPrice: 70, notes: 'Referência atacado regional.' },
  { cropSlug: 'tomate', cropName: 'Tomate', unit: 'Caixa 25 kg', minPrice: 140, avgPrice: 170, maxPrice: 190, notes: 'Tomate Longa Vida / 1ª.' },
  { cropSlug: 'pimentao', cropName: 'Pimentão', unit: 'Caixa 15 kg', minPrice: 30, avgPrice: 45, maxPrice: 60, notes: 'Referência atacado regional.' },
  { cropSlug: 'batata', cropName: 'Batata Inglesa', unit: 'Saca 50 kg', minPrice: 160, avgPrice: 190, maxPrice: 220, notes: 'Batatinha Especial / X.' },
  { cropSlug: 'batata-doce', cropName: 'Batata-Doce', unit: 'Saca 23 kg', minPrice: 60, avgPrice: 65, maxPrice: 80, notes: 'Batata-doce branca / roxa.' },
  { cropSlug: 'alho', cropName: 'Alho', unit: 'Caixa 10 kg', minPrice: 130, avgPrice: 170, maxPrice: 200, notes: 'Alho nacional / importado.' },
  { cropSlug: 'repolho', cropName: 'Repolho', unit: 'Caixa 35 kg', minPrice: 50, avgPrice: 65, maxPrice: 80, notes: 'Repolho verde padrão atacado.' },
  { cropSlug: 'pepino', cropName: 'Pepino', unit: 'Caixa 25 kg', minPrice: 50, avgPrice: 65, maxPrice: 85, notes: 'Referência atacado regional.' },
  { cropSlug: 'mamao', cropName: 'Mamão', unit: 'Caixa 18 kg', minPrice: 35, avgPrice: 40, maxPrice: 50, notes: 'Mamão Formosa / Havaí.' },
  { cropSlug: 'melao', cropName: 'Melão', unit: 'Caixa 14 kg', minPrice: 35, avgPrice: 40, maxPrice: 50, notes: 'Melão amarelo padrão mercado.' },
  { cropSlug: 'melancia', cropName: 'Melancia', unit: 'Kg (1 kg)', minPrice: 0.9, avgPrice: 1.2, maxPrice: 1.8, notes: 'Referência por quilo no atacado.' },
  { cropSlug: 'manga', cropName: 'Manga', unit: 'Caixa 20 kg', minPrice: 40, avgPrice: 50, maxPrice: 65, notes: 'Manga Palmer / Tommy / Espada.' },
  { cropSlug: 'uva', cropName: 'Uva', unit: 'Caixa 20 kg', minPrice: 130, avgPrice: 150, maxPrice: 170, notes: 'Uva de mesa irrigada.' },
  { cropSlug: 'maracuja', cropName: 'Maracujá', unit: 'Saca 15 kg', minPrice: 70, avgPrice: 90, maxPrice: 120, notes: 'Maracujá azedo padrão comercial.' },
  { cropSlug: 'banana', cropName: 'Banana Prata', unit: 'Caixa 15 kg', minPrice: 30, avgPrice: 40, maxPrice: 50, notes: 'Banana Prata 1ª.' },
  { cropSlug: 'limao', cropName: 'Limão', unit: 'Saca 15 kg', minPrice: 50, avgPrice: 75, maxPrice: 140, notes: 'Limão Tahiti / Comum.' },
  { cropSlug: 'goiaba', cropName: 'Goiaba', unit: 'Caixa 20 kg', minPrice: 70, avgPrice: 85, maxPrice: 100, notes: 'Goiaba vermelha de mesa.' },
];

export async function seedDatabase(): Promise<void> {
  const now = new Date().toISOString();

  // 1. Admin inicial (somente se não houver usuário cadastrado)
  const adminCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM admin_users'
  );
  const adminCount = Number(adminCountRow?.count ?? 0);

  if (adminCount === 0) {
    const username = (process.env.ADMIN_USERNAME || 'admin').trim();
    const envHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
    const envPassword = process.env.ADMIN_PASSWORD || '';

    let passwordHash = envHash;
    if (!passwordHash) {
      if (!envPassword) {
        throw new Error(
          'Defina ADMIN_PASSWORD ou ADMIN_PASSWORD_HASH nas variáveis de ambiente antes do primeiro boot.'
        );
      }
      passwordHash = bcrypt.hashSync(envPassword, 12);
    }

    await execute(
      'INSERT INTO admin_users (username, password_hash, created_at, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
      [username, passwordHash, now, now]
    );
  }

  // 2. Configurações comerciais padrão
  for (const [key, value] of Object.entries(INITIAL_SETTINGS)) {
    await execute(
      'INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3) ON CONFLICT (key) DO NOTHING',
      [key, value, now]
    );
  }

  // 2.5. Lojas / Unidades iniciais (Matriz Irecê e Filial Petrolina)
  const storesCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM stores'
  );
  if (Number(storesCountRow?.count ?? 0) === 0) {
    const hoursIreceRow = await queryOne<{ value: string }>(
      "SELECT value FROM settings WHERE key = 'store_hours_irece'"
    );
    const hoursPetrolinaRow = await queryOne<{ value: string }>(
      "SELECT value FROM settings WHERE key = 'store_hours_petrolina'"
    );
    const defaultHours = 'Seg a Sex: 07h30 às 17h30 | Sáb: 07h30 às 12h00';

    const initialStores = [
      {
        badge: 'Matriz',
        name: 'Agricom Irecê',
        address: 'Av. Santos Lopes, 883, Centro',
        cityState: 'Irecê - BA',
        coverage: 'Território de Irecê, Lapão, João Dourado, América Dourada e região',
        hours: hoursIreceRow?.value || defaultHours,
        mapsQuery: 'Av. Santos Lopes, 883, Centro, Irecê - BA',
        displayOrder: 1,
      },
      {
        badge: 'Filial',
        name: 'Agricom Petrolina / Vale do São Francisco',
        address: 'Av. da Integração, 10C, Palhinhas',
        cityState: 'Petrolina - PE',
        coverage: 'Petrolina, Juazeiro, Projeto Senador Nilo Coelho, Maniçoba e Curaçá',
        hours: hoursPetrolinaRow?.value || defaultHours,
        mapsQuery: 'Av. da Integração, 10C, Palhinhas, Petrolina - PE',
        displayOrder: 2,
      },
    ];

    await withTransaction(async (client) => {
      for (const store of initialStores) {
        await client.query(
          `INSERT INTO stores (
            badge, name, address, city_state, coverage, hours, maps_query, whatsapp_number, image_url, display_order, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, '', '', $8, $9, $10)`,
          [
            store.badge,
            store.name,
            store.address,
            store.cityState,
            store.coverage,
            store.hours,
            store.mapsQuery,
            store.displayOrder,
            now,
            now,
          ]
        );
      }
    });
  }

  // 3. Fornecedores iniciais (15 marcas)
  const supplierCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM suppliers'
  );
  if (Number(supplierCountRow?.count ?? 0) === 0) {
    await withTransaction(async (client) => {
      for (let index = 0; index < INITIAL_SUPPLIERS.length; index += 1) {
        const supplier = INITIAL_SUPPLIERS[index];
        await client.query(
          `INSERT INTO suppliers (
            name, category, description, website_url, logo_url, accent_color, display_order, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, '', $5, $6, $7, $8)`,
          [
            supplier.name,
            supplier.category,
            supplier.description,
            supplier.websiteUrl,
            supplier.accentColor,
            index + 1,
            now,
            now,
          ]
        );
      }
    });
  }

  // 4. Regiões de Cotações (6 praças) e Cotações iniciais (20 culturas x 6 praças = 120)
  const regionsCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM quote_regions'
  );
  const quotesCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM market_quotes'
  );

  if (
    Number(regionsCountRow?.count ?? 0) < INITIAL_QUOTE_REGIONS.length ||
    Number(quotesCountRow?.count ?? 0) < INITIAL_QUOTE_REGIONS.length * BASE_CROPS_20.length
  ) {
    await withTransaction(async (client) => {
      for (const r of INITIAL_QUOTE_REGIONS) {
        await client.query(
          `INSERT INTO quote_regions (
            slug, name, short_name, state, source_label, source_url, fallback_url,
            parser_type, fallback_parser_type, auto_sync_enabled, is_active, display_order, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 1, 1, $10, $11)
          ON CONFLICT (slug) DO NOTHING`,
          [
            r.slug,
            r.name,
            r.shortName,
            r.state,
            r.sourceLabel,
            r.sourceUrl,
            r.fallbackUrl,
            r.parserType,
            r.fallbackParserType,
            r.displayOrder,
            now,
          ]
        );
      }

      for (const q of INITIAL_QUOTES) {
        const regionMeta = INITIAL_QUOTE_REGIONS.find((r) => r.slug === q.region);
        await client.query(
          `INSERT INTO market_quotes (
            region, crop_slug, crop_name, unit, min_price, avg_price, max_price, variation_pct, trend, source, notes, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT (region, crop_slug) DO NOTHING`,
          [
            q.region,
            q.cropSlug,
            q.cropName,
            q.unit,
            q.minPrice,
            q.avgPrice,
            q.maxPrice,
            q.variationPct,
            q.trend,
            regionMeta?.sourceLabel || 'Referência Regional (editável no Admin)',
            q.notes,
            now,
          ]
        );
      }

      for (const r of INITIAL_QUOTE_REGIONS) {
        for (const crop of BASE_CROPS_20) {
          await client.query(
            `INSERT INTO market_quotes (
              region, crop_slug, crop_name, unit, min_price, avg_price, max_price, variation_pct, trend, source, notes, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 'stable', $8, $9, $10)
            ON CONFLICT (region, crop_slug) DO NOTHING`,
            [
              r.slug,
              crop.cropSlug,
              crop.cropName,
              crop.unit,
              crop.minPrice,
              crop.avgPrice,
              crop.maxPrice,
              r.sourceLabel,
              crop.notes,
              now,
            ]
          );
        }
      }
    });
  }

  // 5. Anúncio popup inicial
  const popupsCountRow = await queryOne<{ count: string | number }>(
    'SELECT COUNT(*) AS count FROM popup_announcements'
  );
  if (Number(popupsCountRow?.count ?? 0) === 0) {
    await execute(
      `INSERT INTO popup_announcements (
        title, description, badge_text, image_url, cta_label, cta_type, cta_target, is_active, priority, created_at, updated_at
      ) VALUES ($1, $2, $3, '', $4, $5, $6, 1, 1, $7, $8)`,
      [
        'Planeje sua próxima safra com a equipe técnica da Agricom',
        'Sementes híbridas, nutrição para fertirrigação, biológicos e irrigação de precisão com atendimento em Irecê - BA e Petrolina - PE.',
        'Safra & Tecnologia',
        'Solicitar Cotação no WhatsApp',
        'whatsapp',
        'Olá! Gostaria de solicitar uma cotação de insumos para a minha próxima safra.',
        now,
        now,
      ]
    );
  }
}
