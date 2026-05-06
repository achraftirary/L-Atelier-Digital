import { PrismaClient, ProductionStatus, ObservationType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Données de base64 pour les images de test (petites PNG 1x1 pixel)
const SAMPLE_IMAGES = {
  dark: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8//8/AwAI+AL+hc+xkgAAAABJRU5ErkJggg==',
  light: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQYV2NgQAAAAAMAASsJTYkAAAAASUVORK5CYII=',
  quality: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAkAAAAJCAYAAADgkQYQAAAAJ0lEQVQoU2NkYGD4z8DAwMTAwMjExMjEyMDIxMTAwPjoMAwDEhgSBhgGtaQAAAAASUVORK5CYII=',
};

async function main() {
  console.log('🌱 Seed: Destruction des données existantes...');

  // Supprimer les données dans l'ordre des contraintes FK
  await prisma.observation.deleteMany({});
  await prisma.debitSheetMaterial.deleteMany({});
  await prisma.debitSheet.deleteMany({});
  await prisma.projectRequirement.deleteMany({});
  await prisma.productionItem.deleteMany({});
  await prisma.unit.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.material.deleteMany({});
  await prisma.inventoryItem.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🌱 Seed: Création des utilisateurs...');

  const hashPw = (pw: string) => bcrypt.hash(pw, 12);

  await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@atelier-digital.com',
        password: await hashPw('Admin2026!'),
        firstName: 'Administrateur',
        lastName: 'Système',
        role: 'ADMIN',
      },
    }),
    prisma.user.create({
      data: {
        email: 'chef@atelier-digital.com',
        password: await hashPw('Chef2026!'),
        firstName: 'Karim',
        lastName: 'Benchikh',
        role: 'CHEF_PROJET',
      },
    }),
    prisma.user.create({
      data: {
        email: 'tech1@atelier-digital.com',
        password: await hashPw('Tech2026!'),
        firstName: 'Youssef',
        lastName: 'Hamidi',
        role: 'TECHNICIEN',
      },
    }),
    prisma.user.create({
      data: {
        email: 'tech2@atelier-digital.com',
        password: await hashPw('Tech2026!'),
        firstName: 'Mehdi',
        lastName: 'Laroussi',
        role: 'TECHNICIEN',
      },
    }),
  ]);

  console.log('🌱 Seed: Création des projets...');

  // Projets
  const project1 = await prisma.project.create({
    data: {
      name: 'AMICALL HILLS - Phase 1',
      clientName: 'Développement Immobilier Côte d\'Azur',
      expectedEndDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 jours
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Résidence Prestige Monaco',
      clientName: 'Monaco Luxury Homes',
      expectedEndDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 jours
    },
  });

  console.log('🌱 Seed: Création des unités (villas/appartements)...');

  // Unités pour projet 1
  const unit1 = await prisma.unit.create({
    data: {
      unitIdentifier: 'VILLA 9',
      projectId: project1.id,
      internalObservation: 'Client VIP, qualité premium requise',
    },
  });

  const unit2 = await prisma.unit.create({
    data: {
      unitIdentifier: 'VILLA 10',
      projectId: project1.id,
    },
  });

  const unit3 = await prisma.unit.create({
    data: {
      unitIdentifier: 'VILLA 11',
      projectId: project1.id,
    },
  });

  // Unités pour projet 2
  const unit4 = await prisma.unit.create({
    data: {
      unitIdentifier: 'APT A1',
      projectId: project2.id,
    },
  });

  const unit5 = await prisma.unit.create({
    data: {
      unitIdentifier: 'APT A2',
      projectId: project2.id,
    },
  });

  console.log('🌱 Seed: Création des articles d\'inventory (stock de transit)...');

  // Articles d'inventory avec fournisseurs différents
  const inventoryItems = await Promise.all([
    prisma.inventoryItem.create({
      data: {
        name: 'Placard Intégré Chêne Massif 2.5m',
        supplier: 'Menuiserie Provence',
        reference: 'PLO-CHENE-250-A',
        quantityInStock: 5,
        unit: 'pièce',
      },
    }),
    prisma.inventoryItem.create({
      data: {
        name: 'Portes Coulissantes Verre Fumé 1.2m',
        supplier: 'Verrier Méditerranée',
        reference: 'PORTE-VF-120-B',
        quantityInStock: 8,
        unit: 'pièce',
      },
    }),
    prisma.inventoryItem.create({
      data: {
        name: 'Poignées Acier Brossé (Lot 50)',
        supplier: 'Quincaillerie Luxe SA',
        reference: 'POIGN-AB-50',
        quantityInStock: 3,
        unit: 'lot',
      },
    }),
    prisma.inventoryItem.create({
      data: {
        name: 'Étagères Noyer Blanc 40cm',
        supplier: 'Menuiserie Provence',
        reference: 'ETAG-NO-40',
        quantityInStock: 0, // Stock vide!
        unit: 'pièce',
      },
    }),
    prisma.inventoryItem.create({
      data: {
        name: 'Vernis Polyuréthane Haute Brillance',
        supplier: 'Produits Chimiques Côte d\'Azur',
        reference: 'VER-PU-HL-10L',
        quantityInStock: 2,
        unit: 'litre',
      },
    }),
  ]);

  console.log('🌱 Seed: Création des exigences de projet (requirements)...');

  // Requirements avec délais de d'approvisionnement simulés
  const requirement1 = await prisma.projectRequirement.create({
    data: {
      unitId: unit1.id,
      inventoryItemId: inventoryItems[0].id,
      requiredQty: 1,
      receivedQty: 1,
      isReceived: true,
      receivedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 jours avant
    },
  });

  const requirement2 = await prisma.projectRequirement.create({
    data: {
      unitId: unit1.id,
      inventoryItemId: inventoryItems[1].id,
      requiredQty: 2,
      receivedQty: 2,
      isReceived: true,
      receivedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 jours avant
    },
  });

  // Requirement MANQUANT (stock vide)
  const requirement3 = await prisma.projectRequirement.create({
    data: {
      unitId: unit1.id,
      inventoryItemId: inventoryItems[3].id, // Étagères stock=0
      requiredQty: 3,
      receivedQty: 0,
      isReceived: false,
      receivedAt: null,
    },
  });

  // Requirement partiellement reçu
  const requirement4 = await prisma.projectRequirement.create({
    data: {
      unitId: unit2.id,
      inventoryItemId: inventoryItems[0].id,
      requiredQty: 1,
      receivedQty: 1,
      isReceived: true,
      receivedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 jours avant (délai court)
    },
  });

  // Requirements pour villa 10 - en attente
  const requirement5 = await prisma.projectRequirement.create({
    data: {
      unitId: unit3.id,
      inventoryItemId: inventoryItems[2].id,
      requiredQty: 2,
      receivedQty: 0,
      isReceived: false,
      receivedAt: null,
    },
  });

  // Requirements pour Monaco
  const requirement6 = await prisma.projectRequirement.create({
    data: {
      unitId: unit4.id,
      inventoryItemId: inventoryItems[1].id,
      requiredQty: 2,
      receivedQty: 2,
      isReceived: true,
      receivedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), // Vieux délai = problème potentiel
    },
  });

  console.log('🌱 Seed: Création des items de production...');

  // Production items avec différents statuts
  const item1 = await prisma.productionItem.create({
    data: {
      designation: 'MSB PARENTS',
      dimensions: '14308018',
      quantity: 1,
      finishing: 'LAQUE',
      status: ProductionStatus.ATTENTE_PLAN,
      progressPercentage: 0,
      unitId: unit1.id,
      internalObservation: 'En attente du retour de l\'architecte',
    },
  });

  const item2 = await prisma.productionItem.create({
    data: {
      designation: 'PETITE COMMODE',
      dimensions: '8015050',
      quantity: 2,
      finishing: 'VERNIS',
      status: ProductionStatus.EN_COURS_FABRICATION,
      progressPercentage: 50,
      unitId: unit1.id,
    },
  });

  const item3 = await prisma.productionItem.create({
    data: {
      designation: 'BIBLIOTHÈQUE SUR MESURE',
      dimensions: '25060200',
      quantity: 1,
      finishing: 'LAQUE MAT',
      status: ProductionStatus.TERMINE_USINE,
      progressPercentage: 75,
      unitId: unit1.id,
    },
  });

  // Item prêt à être livré (LIVRE)
  const item4 = await prisma.productionItem.create({
    data: {
      designation: 'DRESSING COMPLET',
      dimensions: '30060240',
      quantity: 1,
      finishing: 'CHÊNE NATUREL',
      status: ProductionStatus.LIVRE,
      progressPercentage: 100,
      unitId: unit2.id,
      internalObservation: 'Qualité premium, double vérification effectuée',
    },
  });

  // Item finalisé avec preuve (EN_POSE)
  const item5 = await prisma.productionItem.create({
    data: {
      designation: 'PLACARD CHAMBRE',
      dimensions: '20050200',
      quantity: 1,
      finishing: 'LAQUE',
      status: ProductionStatus.EN_POSE,
      progressPercentage: 100,
      unitId: unit3.id,
    },
  });

  const item6 = await prisma.productionItem.create({
    data: {
      designation: 'BAIE VITRÉE INTÉGRÉE',
      dimensions: '35080300',
      quantity: 1,
      finishing: 'VERNIS BRILLANT',
      status: ProductionStatus.ATTENTE_PLAN,
      progressPercentage: 0,
      unitId: unit4.id,
    },
  });

  console.log('🌱 Seed: Création des observations (photos et commentaires)...');

  // Observations générales
  await prisma.observation.create({
    data: {
      content: 'Malfaçon détectée sur le chant gauche - Retouche en cours',
      isInternal: true,
      type: ObservationType.GENERAL,
      imageUrls: [SAMPLE_IMAGES.quality],
      productionItemId: item2.id,
      unitId: unit1.id,
    },
  });

  // Observation AFTER_WORK (preuve de pose) pour unit2
  await prisma.observation.create({
    data: {
      content: 'Pose validée par poseur - Qualité visuelle conforme. Joints contrôlés. Finition impeccable.',
      isInternal: false,
      type: ObservationType.AFTER_WORK,
      imageUrls: [SAMPLE_IMAGES.quality, SAMPLE_IMAGES.light],
      unitId: unit2.id,
    },
  });

  // Observation AFTER_WORK pour unit3
  await prisma.observation.create({
    data: {
      content: 'Installation terminée. Toutes les portes coulissantes testées. Serrage des vis effectué.',
      isInternal: true,
      type: ObservationType.AFTER_WORK,
      imageUrls: [SAMPLE_IMAGES.quality],
      unitId: unit3.id,
    },
  });

  console.log('🌱 Seed: Création des matériaux et feuilles de débit...');

  // Matériaux
  const materials = await Promise.all([
    prisma.material.create({
      data: {
        name: 'Chêne massif',
        essence: 'Quercus robur',
        dimensions: '25x100x2000',
        stockActuel: 45.5,
        unit: 'kg',
      },
    }),
    prisma.material.create({
      data: {
        name: 'Vernis polyuréthane',
        essence: 'Chimique',
        dimensions: 'Bidon 5L',
        stockActuel: 8,
        unit: 'bidon',
      },
    }),
    prisma.material.create({
      data: {
        name: 'Vis inox M6',
        essence: 'Inox A2',
        dimensions: '50mm',
        stockActuel: 500,
        unit: 'pièce',
      },
    }),
  ]);

  // Feuille de débit pour item1
  await prisma.debitSheet.create({
    data: {
      title: 'Débit MSB PARENTS - VILLA 9',
      unitId: unit1.id,
      productionItemId: item1.id,
      materials: {
        create: [
          {
            materialId: materials[0].id,
            requiredQty: 12.5,
          },
          {
            materialId: materials[1].id,
            requiredQty: 2,
          },
        ],
      },
    },
  });

  // Feuille de débit pour item2
  await prisma.debitSheet.create({
    data: {
      title: 'Débit PETITE COMMODE - VILLA 9 (x2)',
      unitId: unit1.id,
      productionItemId: item2.id,
      materials: {
        create: [
          {
            materialId: materials[0].id,
            requiredQty: 8,
          },
          {
            materialId: materials[2].id,
            requiredQty: 24,
          },
        ],
      },
    },
  });

  console.log('✅ Seed: Terminé avec succès!');
  console.log('📊 Données créées:');
  console.log(`  - ${2} projets`);
  console.log(`  - ${5} unités`);
  console.log(`  - ${6} items de production`);
  console.log(`  - ${inventoryItems.length} articles d'inventory`);
  console.log(`  - ${6} requirements de projet`);
  console.log(`  - ${3} observations`);
  console.log(`  - ${materials.length} matériaux`);
  console.log(`\n💡 À tester:\n  ✓ Cliquez "Prédictions" pour voir les alertes logistiques\n  ✓ Onglet "Stock" pour voir les exigences manquantes\n  ✓ Dashboard pour les stats de performance\n  ✓ Kanban pour voir les items en différents statuts`);
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
