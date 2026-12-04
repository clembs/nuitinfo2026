-- Données de départ, à exécuter sur des tables vides.
-- Images : photos Unsplash sous licence Unsplash (libre d’utilisation, sans attribution obligatoire).

SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO `annees` (`id`, `annees`) VALUES
(1, '2026'),
(2, '2027'),
(3, '2028'),
(4, '2029'),
(5, '2030'),
(6, '2031'),
(7, '2032'),
(8, '2033'),
(9, '2034'),
(10, '2035'),
(11, '2036'),
(12, '2037'),
(13, '2038'),
(14, '2039'),
(15, '2040'),
(16, '2041'),
(17, '2042'),
(18, '2043'),
(19, '2044'),
(20, '2045'),
(21, '2046');

INSERT INTO `thematiques` (`id`, `libelle`, `description`) VALUES
(1, 'Politique et satire', 'Inventions abordant la politique, les institutions et la société à travers l’humour, la caricature ou la satire.'),
(2, 'Informatique et culture numérique', 'Inventions issues de l’informatique, des technologies numériques, de la programmation et de la culture web.'),
(3, 'Politique et élections', 'Inventions qui bousculent les élections, les partis politiques et la vie démocratique.'),
(4, 'Jeux vidéo et culture geek', 'Inventions inspirées des jeux vidéo, des communautés de joueurs et de la culture geek.'),
(5, 'Technologies et innovations', 'Objets du quotidien réinventés, gadgets improbables et innovations dont personne n’avait demandé l’existence.'),
(6, 'Science, philosophie et science-fiction', 'Inventions qui touchent aux grandes questions scientifiques, philosophiques et existentielles.'),
(7, 'Énergie et climat', 'Inventions qui produisent, stockent ou économisent l’énergie, et aident à limiter le dérèglement climatique.'),
(8, 'Santé et médecine', 'Découvertes médicales, dispositifs de soin et innovations qui rendent la santé plus accessible.'),
(9, 'Villes et mobilités', 'Nouvelles façons de se déplacer, de construire et d’habiter les villes et les campagnes.'),
(10, 'Agriculture et alimentation', 'Innovations pour cultiver, nourrir et préserver les sols, l’eau et la biodiversité.'),
(11, 'Océans, air et espace', 'Inventions qui explorent, observent ou protègent les océans, l’atmosphère et l’espace.'),
(12, 'Matériaux et économie circulaire', 'Nouveaux matériaux, recyclage, réparation et réemploi.');

INSERT INTO `inventeurs` (`id`, `nom`, `prenom`, `image_url`, `date_naissance`, `date_deces`, `contenu`) VALUES
(1, 'Martin', 'Alex', '', '1979-04-12 00:00:00', NULL, 'Ingénieur en énergie passé par la recherche sur la fusion. Travaille dans un hangar de Saint-Nazaire où il construit, seul ou presque, des prototypes que les grands laboratoires jugeaient irréalisables.'),
(2, 'Bernard', 'Camille', '', '1990-08-23 00:00:00', NULL, 'Informaticienne et militante du logiciel libre. Coordonne des communautés de milliers de bénévoles qui conçoivent des outils numériques publics, ouverts et sobres.'),
(3, 'Dubois', 'Sarah', '', '1984-02-15 00:00:00', NULL, 'Politologue. Conçoit et teste sur le terrain de nouvelles formes de démocratie : tirage au sort, assemblées citoyennes, modes de scrutin.'),
(4, 'Morel', 'Lucas', '', '1993-11-03 00:00:00', NULL, 'Game designer devenu chercheur en sciences participatives. Transforme des problèmes scientifiques en jeux auxquels participent des millions de joueurs.'),
(5, 'Petit', 'Emma', '', '1988-06-19 00:00:00', NULL, 'Designer industrielle et fondatrice d’un réseau de fab labs. Spécialiste des objets réparables, démontables et fabriqués localement.'),
(6, 'Leroy', 'Hugo', '', '1975-09-27 00:00:00', NULL, 'Physicien des matériaux au caractère imprévisible. Plusieurs de ses découvertes sont nées d’expériences qui ont mal tourné.'),
(7, 'Garnier', 'Inès', '', '1986-03-14 00:00:00', NULL, 'Biologiste. Fait travailler bactéries, levures et champignons pour fabriquer des matériaux, recycler des déchets ou produire des médicaments.'),
(8, 'Roux', 'Théo', '', '1982-07-02 00:00:00', NULL, 'Urbaniste et ingénieur des transports. Défend des villes où l’on se déplace à pied, à vélo et en transports en commun.'),
(9, 'Fontaine', 'Léa', '', '1991-10-21 00:00:00', NULL, 'Ingénieure agronome et paysanne. Travaille avec des collectifs d’agriculteurs sur l’agroécologie, les semences et l’eau.'),
(10, 'Chevalier', 'Malik', '', '1980-05-30 00:00:00', NULL, 'Médecin et chercheur. Conçoit des dispositifs médicaux simples et bon marché, pensés pour les déserts médicaux et les pays à faibles revenus.'),
(11, 'Lambert', 'Zoé', '', '1989-12-08 00:00:00', NULL, 'Océanographe. Passe la moitié de l’année en mer, à observer et réparer les écosystèmes marins.'),
(12, 'Mercier', 'Jules', '', '1977-01-25 00:00:00', NULL, 'Ingénieur aérospatial. A quitté l’industrie pour concevoir, avec des étudiants et des amateurs, des satellites et des engins à bas coût.');

INSERT INTO `inventions` (`id`, `slug`, `titre`, `image_url`, `date_creation`, `contenu`, `annee_id`) VALUES
(1, 'le-beton-de-chanvre-qui-capte-le-carbone', 'Le béton de chanvre qui capte le carbone', 'https://images.unsplash.com/photo-1498671546682-94a232c26d17?w=1200&q=80&auto=format&fit=crop', '2026-01-22 00:00:00', 'Un mélange de chènevotte, de chaux et de cendres agricoles qui absorbe du CO₂ en durcissant. Un mètre cube stocke davantage de carbone qu’il n’en a fallu pour le produire.

Mis au point dans un hangar de la Drôme par une équipe de maçons et de chimistes, il a d’abord servi à rénover une école, avant d’être adopté par les bailleurs sociaux de toute la région.', 1),
(2, 'la-batterie-au-sel-de-guerande', 'La batterie au sel de Guérande', 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=1200&q=80&auto=format&fit=crop', '2026-02-17 00:00:00', 'Une batterie sodium-ion dont l’électrolyte est fabriqué à partir du sel des marais salants, sans lithium ni cobalt. Moins dense qu’une batterie classique, elle supporte en revanche plus de 10 000 cycles de charge.

Les premiers prototypes, assemblés dans un garage nantais, alimentent aujourd’hui l’éclairage public de plusieurs communes de Loire-Atlantique.', 1),
(3, 'le-filet-a-brouillard-des-cevennes', 'Le filet à brouillard des Cévennes', 'https://images.unsplash.com/photo-1486707471592-8e7eb7e36f78?w=1200&q=80&auto=format&fit=crop', '2026-03-29 00:00:00', 'De grands filets tendus sur les crêtes capturent les gouttelettes du brouillard. Chaque mètre carré recueille jusqu’à 12 litres d’eau par jour, sans pompe ni électricité.

Inspirés de techniques andines, ils approvisionnent désormais les troupeaux et les potagers de hameaux privés d’eau pendant les étés de sécheresse.', 1),
(4, 'le-registre-ouvert-des-reparations', 'Le registre ouvert des réparations', 'https://images.unsplash.com/photo-1517420704952-d9f39e95b43e?w=1200&q=80&auto=format&fit=crop', '2026-04-30 00:00:00', 'Une base de données libre qui rassemble les plans, schémas et pièces détachées de plus de 40 000 appareils. Chaque fiche est rédigée et vérifiée par des bénévoles des ateliers de réparation.

Elle a contraint plusieurs fabricants à publier leurs propres documents techniques, sous peine d’être devancés par la communauté.', 1),
(5, 'le-capteur-de-pollen-de-poche', 'Le capteur de pollen de poche', 'https://images.unsplash.com/photo-1604400247036-e0b38afce25c?w=1200&q=80&auto=format&fit=crop', '2026-05-12 00:00:00', 'Un boîtier de la taille d’une boîte d’allumettes qui aspire l’air, photographie les grains de pollen au microscope et identifie leur espèce. Les données alimentent une carte des allergies en temps réel.

Développé par un allergologue lassé des prévisions trop vagues, il est distribué gratuitement aux patients asthmatiques de plusieurs CHU.', 1),
(6, 'le-velo-cargo-a-toit-solaire', 'Le vélo-cargo à toit solaire', 'https://images.unsplash.com/photo-1607980909568-cde775c48cdf?w=1200&q=80&auto=format&fit=crop', '2026-06-08 00:00:00', 'Un vélo-cargo dont le toit en panneaux souples recharge la batterie d’assistance pendant les livraisons. Il parcourt 80 km par jour sans jamais être branché.

Conçu avec une coopérative de livreurs bordelais, il est fabriqué sous licence libre dans des ateliers d’insertion.', 1),
(7, 'l-assemblee-citoyenne-permanente', 'L’assemblée citoyenne permanente', 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?w=1200&q=80&auto=format&fit=crop', '2026-07-03 00:00:00', 'Cent citoyens tirés au sort siègent pendant un an aux côtés du conseil régional, avec le pouvoir d’inscrire des sujets à l’ordre du jour et de demander des comptes aux élus.

L’expérience, lancée en Bretagne, s’appuie sur une méthode de délibération testée pendant dix ans par une équipe de politologues.', 1),
(8, 'le-jeu-qui-replie-les-proteines', 'Le jeu qui replie les protéines', 'https://images.unsplash.com/photo-1638258581353-0ab658542e73?w=1200&q=80&auto=format&fit=crop', '2026-09-15 00:00:00', 'Un jeu de puzzle en ligne où les joueurs tordent et plient des chaînes de molécules pour trouver leur forme la plus stable. Les meilleures solutions sont testées en laboratoire.

En six mois, 200 000 joueurs ont proposé la structure d’une enzyme que les ordinateurs n’arrivaient pas à prédire.', 1),
(9, 'la-peinture-qui-refroidit-les-toits', 'La peinture qui refroidit les toits', 'https://images.unsplash.com/photo-1643155316153-bce5d5f55d34?w=1200&q=80&auto=format&fit=crop', '2026-10-20 00:00:00', 'Une peinture blanche chargée de sulfate de baryum qui renvoie 98 % du rayonnement solaire et évacue la chaleur vers le ciel. Un toit peint reste plus frais que l’air ambiant, même en plein midi.

Testée sur les écoles de Marseille pendant la canicule, elle a fait baisser la température des salles de classe de six degrés.', 1),
(10, 'la-ruche-thermique-anti-varroa', 'La ruche thermique anti-varroa', 'https://images.unsplash.com/photo-1647427062468-74ff21e8934f?w=1200&q=80&auto=format&fit=crop', '2026-11-25 00:00:00', 'Une ruche qui chauffe brièvement son couvain à 42 °C, une température que les abeilles supportent mais qui tue le varroa, l’acarien responsable de l’effondrement des colonies.

Mise au point par une apicultrice et un électronicien, elle évite tout traitement chimique.', 1),
(11, 'la-tuile-solaire-en-verre-recycle', 'La tuile solaire en verre recyclé', 'https://images.unsplash.com/photo-1655300256335-beef51a914fe?w=1200&q=80&auto=format&fit=crop', '2027-01-13 00:00:00', 'Une tuile en verre fondu à partir de bouteilles collectées, qui intègre une cellule photovoltaïque invisible depuis la rue.

Elle a permis d’équiper des toits classés aux monuments historiques, jusque-là interdits de panneaux solaires.', 2),
(12, 'le-vote-chiffre-de-bout-en-bout', 'Le vote chiffré de bout en bout', 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=1200&q=80&auto=format&fit=crop', '2027-02-24 00:00:00', 'Un système de vote en ligne libre où chaque électeur peut vérifier que son bulletin a été compté, sans que personne ne puisse savoir pour qui il a voté.

Son code a été audité publiquement pendant un an par des centaines de chercheurs avant d’être utilisé pour un référendum local.', 2),
(13, 'le-pansement-qui-detecte-l-infection', 'Le pansement qui détecte l’infection', 'https://images.unsplash.com/photo-1609840534277-88833ef3ddeb?w=1200&q=80&auto=format&fit=crop', '2027-03-18 00:00:00', 'Un pansement qui change de couleur quand les bactéries d’une plaie commencent à proliférer, avant même l’apparition des premiers symptômes.

Il réduit de moitié les antibiotiques prescrits par précaution dans les services de grands brûlés.', 2),
(14, 'la-champignonniere-de-parking', 'La champignonnière de parking', 'https://images.unsplash.com/photo-1629457442277-918387fec70c?w=1200&q=80&auto=format&fit=crop', '2027-04-09 00:00:00', 'Des parkings souterrains désaffectés convertis en fermes de champignons et d’endives, cultivés sur le marc de café récupéré dans les bars du quartier.

La première ferme, sous un centre commercial lyonnais, produit deux tonnes de pleurotes par mois.', 2),
(15, 'le-gant-qui-traduit-la-langue-des-signes', 'Le gant qui traduit la langue des signes', 'https://images.unsplash.com/photo-1585577028863-35a3349c60db?w=1200&q=80&auto=format&fit=crop', '2027-05-21 00:00:00', 'Des gants équipés de capteurs de flexion qui traduisent la langue des signes française en voix de synthèse, et inversement en texte sur une montre.

Le projet a été mené avec une association de personnes sourdes, qui a imposé que la traduction reste un complément, jamais une obligation.', 2),
(16, 'l-eolienne-de-toit-sans-pales', 'L’éolienne de toit sans pales', 'https://images.unsplash.com/photo-1508791290064-c27cc1ef7a9a?w=1200&q=80&auto=format&fit=crop', '2027-06-30 00:00:00', 'Un mât qui oscille sous l’effet des tourbillons du vent et produit de l’électricité sans pales, sans bruit et sans danger pour les oiseaux.

Elle s’installe sur les toits des immeubles, où les éoliennes classiques étaient trop bruyantes.', 2),
(17, 'le-plastique-de-petit-lait', 'Le plastique de petit-lait', 'https://images.unsplash.com/photo-1631379578550-7038263db699?w=1200&q=80&auto=format&fit=crop', '2027-08-12 00:00:00', 'Un bioplastique fabriqué à partir du lactosérum, un résidu de fromagerie jusqu’ici rejeté. Il se composte en quelques semaines.

Une coopérative de Comté en fabrique désormais ses propres emballages.', 2),
(18, 'le-recif-imprime-en-3d', 'Le récif imprimé en 3D', 'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?w=1200&q=80&auto=format&fit=crop', '2027-09-07 00:00:00', 'Des blocs de céramique poreuse imprimés en 3D qui reproduisent la structure complexe des récifs et offrent un support aux coraux et aux larves de poissons.

Immergés au large de la Corse, ils ont été colonisés par 140 espèces en deux ans.', 2),
(19, 'le-simulateur-de-crues-citoyen', 'Le simulateur de crues citoyen', 'https://images.unsplash.com/photo-1604275689235-fdc521556c16?w=1200&q=80&auto=format&fit=crop', '2027-10-15 00:00:00', 'Un jeu de gestion où les habitants d’une ville redessinent les quartiers inondables et voient en direct l’effet de leurs choix sur une crue centennale.

Les propositions des joueurs ont servi de base au nouveau plan de prévention des risques de Nîmes.', 2),
(20, 'le-stethoscope-a-trois-euros', 'Le stéthoscope à trois euros', 'https://images.unsplash.com/photo-1642969164999-979483e21601?w=1200&q=80&auto=format&fit=crop', '2027-11-28 00:00:00', 'Un stéthoscope imprimé en 3D, aussi précis que les modèles professionnels, dont les plans sont libres et la fabrication ne coûte que trois euros.

Il équipe des dispensaires dans quarante pays, imprimé sur place par les soignants eux-mêmes.', 2),
(21, 'le-moteur-ionique-de-nanosatellite', 'Le moteur ionique de nanosatellite', 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200&q=80&auto=format&fit=crop', '2028-01-19 00:00:00', 'Un propulseur électrique miniature qui permet aux nanosatellites de changer d’orbite, puis de se désorbiter en fin de vie au lieu de devenir des débris.

Développé par une équipe d’étudiants toulousains, il est aujourd’hui obligatoire pour tout satellite lancé depuis l’Europe.', 3),
(22, 'le-dessalinisateur-en-valise', 'Le dessalinisateur en valise', 'https://images.unsplash.com/photo-1527066236128-2ff79f7b9705?w=1200&q=80&auto=format&fit=crop', '2028-02-29 00:00:00', 'Un dessalinisateur solaire de la taille d’une valise qui produit vingt litres d’eau potable par jour à partir d’eau de mer, sans électricité ni filtre à remplacer.

Il est utilisé sur les îles bretonnes privées d’eau courante l’été, et par les ONG lors des catastrophes.', 3),
(23, 'le-compteur-electrique-ouvert', 'Le compteur électrique ouvert', 'https://images.unsplash.com/photo-1604177420682-0c840feb01de?w=1200&q=80&auto=format&fit=crop', '2028-03-23 00:00:00', 'Un compteur dont le matériel et le logiciel sont publics, et qui permet à chaque foyer de savoir quel appareil consomme quoi, sans transmettre ses données à personne.

Il a été adopté par plusieurs régies municipales d’électricité.', 3),
(24, 'la-bacterie-mangeuse-de-pet', 'La bactérie mangeuse de PET', 'https://images.unsplash.com/photo-1616118132534-381148898bb4?w=1200&q=80&auto=format&fit=crop', '2028-04-26 00:00:00', 'Une souche de bactérie sélectionnée dans une décharge qui digère les bouteilles en PET et les réduit en briques chimiques réutilisables pour fabriquer du plastique neuf.

Le premier réacteur industriel, installé près de Clermont-Ferrand, recycle 50 000 tonnes de plastique par an.', 3),
(25, 'le-bus-a-recharge-eclair', 'Le bus à recharge éclair', 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=1200&q=80&auto=format&fit=crop', '2028-05-30 00:00:00', 'Un bus électrique qui se recharge en vingt secondes à chaque arrêt grâce à un bras installé sur l’abri, ce qui permet d’embarquer une batterie dix fois plus petite.

Les réseaux de Grenoble et d’Angers l’ont généralisé sur leurs lignes principales.', 3),
(26, 'le-budget-participatif-libre', 'Le budget participatif libre', 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=1200&q=80&auto=format&fit=crop', '2028-06-14 00:00:00', 'Une plateforme libre qui permet aux habitants de proposer, chiffrer et voter des projets financés par une part du budget municipal.

Plus de 900 communes l’utilisent ; certaines y consacrent un quart de leurs investissements.', 3),
(27, 'la-main-prothetique-a-cinquante-euros', 'La main prothétique à cinquante euros', 'https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?w=1200&q=80&auto=format&fit=crop', '2028-07-27 00:00:00', 'Une prothèse de main imprimée en 3D, commandée par les muscles de l’avant-bras, et ajustée en une après-midi par un fab lab.

Le projet a commencé pour un enfant de huit ans ; il équipe aujourd’hui des milliers de personnes.', 3),
(28, 'le-riz-qui-pousse-dans-l-eau-salee', 'Le riz qui pousse dans l’eau salée', 'https://images.unsplash.com/photo-1602989106211-81de671c23a9?w=1200&q=80&auto=format&fit=crop', '2028-08-19 00:00:00', 'Une variété de riz obtenue par croisements traditionnels avec des espèces sauvages de mangrove, capable de pousser dans des rizières envahies par la mer.

Elle a été sélectionnée en Camargue, où la montée des eaux menaçait les cultures.', 3),
(29, 'la-chasse-aux-exoplanetes-en-reseau', 'La chasse aux exoplanètes en réseau', 'https://images.unsplash.com/photo-1628498188904-036f5e25e93e?w=1200&q=80&auto=format&fit=crop', '2028-10-04 00:00:00', 'Un jeu en ligne où les joueurs examinent les courbes de lumière des étoiles pour repérer la baisse de luminosité qui trahit le passage d’une planète.

Les joueurs ont découvert 312 exoplanètes, dont une dans la zone habitable de son étoile.', 3),
(30, 'la-batterie-de-sable-chaud', 'La batterie de sable chaud', 'https://images.unsplash.com/photo-1488197047962-b48492212cda?w=1200&q=80&auto=format&fit=crop', '2028-11-16 00:00:00', 'Un silo rempli de sable chauffé à 500 °C par l’électricité éolienne en surplus, qui restitue sa chaleur au réseau de chauffage urbain pendant des mois.

Le premier silo chauffe tout un quartier de Dunkerque pendant l’hiver.', 3),
(31, 'l-aimant-sans-terres-rares', 'L’aimant sans terres rares', 'https://images.unsplash.com/photo-1534224039826-c7a0eda0e6b3?w=1200&q=80&auto=format&fit=crop', '2029-01-11 00:00:00', 'Un aimant permanent en nitrure de fer, aussi puissant que les aimants au néodyme mais fabriqué à partir de matériaux abondants.

Il a été découvert par hasard lors d’une expérience ratée dans un laboratoire de Grenoble, puis mis au point en trois ans.', 4),
(32, 'le-vaccin-qui-se-passe-de-frigo', 'Le vaccin qui se passe de frigo', 'https://images.unsplash.com/photo-1618015358954-344302f421a4?w=1200&q=80&auto=format&fit=crop', '2029-02-21 00:00:00', 'Un procédé d’enrobage dans de la soie qui permet de conserver les vaccins à température ambiante pendant six mois.

Il a supprimé le principal obstacle aux campagnes de vaccination dans les zones sans électricité.', 4),
(33, 'le-sol-fertile-de-chantier', 'Le sol fertile de chantier', 'https://images.unsplash.com/photo-1492496913980-501348b61469?w=1200&q=80&auto=format&fit=crop', '2029-03-27 00:00:00', 'Un sol reconstitué à partir de terres de déblais, de compost urbain et de broyats de béton, capable d’accueillir des arbres et des potagers.

Il évite d’arracher de la terre agricole pour verdir les villes. Paris en a produit 200 000 tonnes.', 4),
(34, 'le-reseau-maille-de-secours', 'Le réseau maillé de secours', 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?w=1200&q=80&auto=format&fit=crop', '2029-04-18 00:00:00', 'Une application qui relie les téléphones entre eux par Bluetooth et Wi-Fi pour faire circuler messages et alertes quand les antennes sont coupées.

Elle a permis de coordonner les secours pendant les inondations de la vallée de la Roya.', 4),
(35, 'le-cargo-a-voiles-rigides', 'Le cargo à voiles rigides', 'https://images.unsplash.com/photo-1527685609591-44b0aef2400b?w=1200&q=80&auto=format&fit=crop', '2029-05-26 00:00:00', 'Un navire de marchandises propulsé par quatre ailes rigides automatisées, qui réduisent de 80 % sa consommation de carburant.

Construit à Saint-Nazaire, il assure la liaison régulière avec les Antilles.', 4),
(36, 'le-cuir-d-algues', 'Le cuir d’algues', 'https://images.unsplash.com/photo-1637310934931-599fde9b0db0?w=1200&q=80&auto=format&fit=crop', '2029-06-23 00:00:00', 'Un matériau souple et résistant fabriqué à partir d’algues brunes récoltées sur les côtes bretonnes, qui remplace le cuir et le similicuir.

Il est fabriqué par une coopérative de goémoniers.', 4),
(37, 'la-chambre-des-generations-futures', 'La chambre des générations futures', 'https://images.unsplash.com/photo-1652753284924-81f8e96a8d09?w=1200&q=80&auto=format&fit=crop', '2029-07-31 00:00:00', 'Une assemblée consultative dont les membres sont chargés de défendre les intérêts de ceux qui naîtront dans cinquante ans. Elle peut retarder une loi d’un an.

Elle a déjà imposé une étude d’impact climatique sur trois grands projets d’infrastructure.', 4),
(38, 'les-lunettes-qui-sous-titrent-le-monde', 'Les lunettes qui sous-titrent le monde', 'https://images.unsplash.com/photo-1581239125393-67d48d3dd429?w=1200&q=80&auto=format&fit=crop', '2029-09-05 00:00:00', 'Des lunettes qui affichent en sous-titres les paroles des personnes autour, pour les personnes sourdes et malentendantes.

Toute la reconnaissance vocale fonctionne dans la monture, sans connexion internet.', 4),
(39, 'le-casse-tete-de-la-renovation-thermique', 'Le casse-tête de la rénovation thermique', 'https://images.unsplash.com/photo-1607400201889-565b1ee75f8e?w=1200&q=80&auto=format&fit=crop', '2029-10-22 00:00:00', 'Un jeu de puzzle où l’on rénove des logements en choisissant isolants, fenêtres et chauffage, sous contrainte de budget. Les niveaux sont de vrais logements.

Les solutions des joueurs sont transmises aux artisans, qui y trouvent souvent des idées.', 4),
(40, 'la-tour-en-bois-de-trente-etages', 'La tour en bois de trente étages', 'https://images.unsplash.com/photo-1515713519566-6f9bf3b4a07a?w=1200&q=80&auto=format&fit=crop', '2029-12-01 00:00:00', 'Un immeuble de 100 mètres construit en bois lamellé-croisé issu de forêts françaises, qui stocke plus de carbone qu’il n’en a émis.

Les ingénieurs ont dû inventer de nouveaux assemblages résistants au feu pour obtenir le permis de construire.', 4),
(41, 'la-pile-a-boue', 'La pile à boue', 'https://images.unsplash.com/photo-1655301799262-92b5570549a4?w=1200&q=80&auto=format&fit=crop', '2030-01-14 00:00:00', 'Une pile à combustible microbienne qui produit de l’électricité grâce aux bactéries des boues de stations d’épuration.

Elle alimente les capteurs et l’éclairage de plusieurs stations, qui sont devenues autonomes en énergie.', 5),
(42, 'la-valve-cardiaque-imprimee', 'La valve cardiaque imprimée', 'https://images.unsplash.com/photo-1618939304347-e91b1f33d2ab?w=1200&q=80&auto=format&fit=crop', '2030-02-25 00:00:00', 'Une valve cardiaque imprimée en 3D à partir des propres cellules du patient, qui grandit avec lui au lieu d’être remplacée.

Elle évite aux enfants opérés de devoir subir une nouvelle intervention tous les cinq ans.', 5),
(43, 'le-chauffage-par-les-data-centers', 'Le chauffage par les data centers', 'https://images.unsplash.com/photo-1584169417032-d34e8d805e8b?w=1200&q=80&auto=format&fit=crop', '2030-03-30 00:00:00', 'Un réseau qui récupère la chaleur des serveurs informatiques pour chauffer des logements, des piscines et des serres.

À Strasbourg, un centre de données chauffe désormais 4 000 appartements.', 5),
(44, 'la-rue-eponge', 'La rue-éponge', 'https://images.unsplash.com/photo-1527766833261-b09c3163a791?w=1200&q=80&auto=format&fit=crop', '2030-04-24 00:00:00', 'Des rues dont les trottoirs perméables et les noues plantées absorbent les pluies d’orage et rechargent les nappes au lieu de saturer les égouts.

Le dispositif a évité trois inondations à Lille en une seule année.', 5),
(45, 'le-ble-vivace', 'Le blé vivace', 'https://images.unsplash.com/photo-1529511582893-2d7e684dd128?w=1200&q=80&auto=format&fit=crop', '2030-05-19 00:00:00', 'Une variété de blé qui repousse plusieurs années de suite sans être resemée, grâce à des racines de trois mètres qui retiennent le sol et l’eau.

Vingt ans de croisements ont été nécessaires pour obtenir un rendement suffisant.', 5),
(46, 'le-registre-des-lobbies-en-temps-reel', 'Le registre des lobbies en temps réel', 'https://images.unsplash.com/photo-1583521214690-73421a1829a9?w=1200&q=80&auto=format&fit=crop', '2030-06-11 00:00:00', 'Une plateforme publique qui recense chaque rendez-vous entre élus et représentants d’intérêts, ainsi que les amendements qui en découlent.

Elle a été créée par une association avant d’être rendue obligatoire par la loi.', 5),
(47, 'le-drone-semeur-de-forets', 'Le drone semeur de forêts', 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=1200&q=80&auto=format&fit=crop', '2030-07-22 00:00:00', 'Un drone qui tire des capsules de graines enrobées d’argile et de nutriments dans les zones brûlées ou trop escarpées pour être replantées à la main.

Il plante 40 000 arbres par jour sur les pentes des Maures dévastées par les incendies.', 5),
(48, 'le-depistage-du-cancer-par-l-haleine', 'Le dépistage du cancer par l’haleine', 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?w=1200&q=80&auto=format&fit=crop', '2030-09-09 00:00:00', 'Un appareil dans lequel on souffle pendant une minute pour détecter les molécules caractéristiques de plusieurs cancers.

Il permet d’envoyer vers des examens plus poussés les patients à risque, sans prise de sang.', 5),
(49, 'la-cartographie-des-abysses-en-jeu', 'La cartographie des abysses en jeu', 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1200&q=80&auto=format&fit=crop', '2030-10-28 00:00:00', 'Un jeu en ligne où les joueurs reconstruisent le relief du fond des océans à partir de données de sonar brutes.

En deux ans, ils ont cartographié une surface plus grande que la France.', 5),
(50, 'le-verre-qui-se-repare-seul', 'Le verre qui se répare seul', 'https://images.unsplash.com/photo-1527352774566-e4916e36c645?w=1200&q=80&auto=format&fit=crop', '2030-12-03 00:00:00', 'Un verre dont les fissures se referment d’elles-mêmes quand on presse les morceaux l’un contre l’autre, à température ambiante.

Il équipe les écrans de téléphones, qui peuvent désormais survivre à une chute.', 5),
(51, 'le-panneau-solaire-imprime', 'Le panneau solaire imprimé', 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=1200&q=80&auto=format&fit=crop', '2031-01-21 00:00:00', 'Des cellules solaires en pérovskite imprimées comme un journal sur des films souples, dix fois moins chères que le silicium.

Elles recouvrent les façades et les bâches de serres agricoles.', 6),
(52, 'le-tissu-climatiseur', 'Le tissu climatiseur', 'https://images.unsplash.com/photo-1601056639638-c53c50e13ead?w=1200&q=80&auto=format&fit=crop', '2031-02-26 00:00:00', 'Un textile qui laisse passer le rayonnement infrarouge du corps, ce qui rafraîchit son porteur de trois degrés sans énergie.

Les uniformes des ouvriers du bâtiment en sont équipés pendant les canicules.', 6),
(53, 'le-refrigerateur-magnetique', 'Le réfrigérateur magnétique', 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200&q=80&auto=format&fit=crop', '2031-03-31 00:00:00', 'Un réfrigérateur qui produit du froid grâce à des matériaux magnétiques au lieu de gaz réfrigérants, deux fois plus économe et silencieux.

Il élimine les gaz frigorigènes, puissants gaz à effet de serre.', 6),
(54, 'l-archive-sur-adn', 'L’archive sur ADN', 'https://images.unsplash.com/photo-1637929476734-bd7f5f78e40a?w=1200&q=80&auto=format&fit=crop', '2031-04-16 00:00:00', 'Un procédé qui stocke des données numériques dans des brins d’ADN synthétique, lisibles pendant des milliers d’années.

La Bibliothèque nationale y a copié l’intégralité de ses archives dans un tube de la taille d’un doigt.', 6),
(55, 'le-train-leger-des-petites-lignes', 'Le train léger des petites lignes', 'https://images.unsplash.com/photo-1426086800127-2601510ca027?w=1200&q=80&auto=format&fit=crop', '2031-05-28 00:00:00', 'Un train léger et économique, conçu pour rouvrir les petites lignes rurales fermées depuis des décennies.

Quinze lignes ont été rouvertes ; certaines gares avaient été transformées en maisons.', 6),
(56, 'la-moule-sentinelle', 'La moule sentinelle', 'https://images.unsplash.com/photo-1600265721436-734abbfe2137?w=1200&q=80&auto=format&fit=crop', '2031-06-19 00:00:00', 'Des moules équipées de capteurs qui mesurent l’ouverture de leur coquille. Quand l’eau se pollue, elles se ferment et l’alerte est donnée.

Elles surveillent les prises d’eau potable de plusieurs villes.', 6),
(57, 'la-clinique-mobile-rurale', 'La clinique mobile rurale', 'https://images.unsplash.com/photo-1619025873875-59dfdd2bbbd6?w=1200&q=80&auto=format&fit=crop', '2031-07-24 00:00:00', 'Un camion équipé d’un cabinet médical complet, d’un échographe et d’une liaison avec des spécialistes, qui sillonne les déserts médicaux.

Il a été imaginé par un collectif de médecins à la retraite.', 6),
(58, 'le-jugement-majoritaire', 'Le jugement majoritaire', 'https://images.unsplash.com/photo-1494172961521-33799ddd43a5?w=1200&q=80&auto=format&fit=crop', '2031-09-10 00:00:00', 'Un mode de scrutin où les électeurs attribuent une mention à chaque candidat au lieu d’en choisir un seul, ce qui limite le vote utile.

Après des années de tests, il a été adopté pour les élections municipales de plusieurs grandes villes.', 6),
(59, 'la-lentille-de-contact-qui-mesure-le-glucose', 'La lentille de contact qui mesure le glucose', 'https://images.unsplash.com/photo-1530707114297-4af4b3cafe16?w=1200&q=80&auto=format&fit=crop', '2031-10-30 00:00:00', 'Une lentille de contact qui mesure le taux de sucre dans les larmes et le transmet à un téléphone.

Elle évite aux personnes diabétiques plusieurs piqûres par jour.', 6),
(60, 'le-jeu-du-bassin-versant', 'Le jeu du bassin versant', 'https://images.unsplash.com/photo-1531252582519-2d7e6795be96?w=1200&q=80&auto=format&fit=crop', '2031-12-08 00:00:00', 'Un jeu coopératif en ligne où agriculteurs, élus et habitants partagent la ressource en eau d’une vallée et simulent vingt ans de sécheresse.

Il a permis de débloquer un conflit sur l’eau qui durait depuis quinze ans dans les Deux-Sèvres.', 6),
(61, 'la-feuille-artificielle', 'La feuille artificielle', 'https://images.unsplash.com/photo-1497250681960-ef046c08a56e?w=1200&q=80&auto=format&fit=crop', '2032-01-20 00:00:00', 'Une plaque de silicium et de catalyseurs qui, plongée dans l’eau au soleil, produit de l’hydrogène comme une feuille produit du sucre.

Son rendement dépasse celui de la photosynthèse naturelle.', 7),
(62, 'le-satellite-nettoyeur', 'Le satellite nettoyeur', 'https://images.unsplash.com/photo-1643330683233-ff2ac89b002c?w=1200&q=80&auto=format&fit=crop', '2032-02-23 00:00:00', 'Un satellite équipé d’un filet et d’un harpon qui capture les débris spatiaux pour les faire brûler dans l’atmosphère.

Il a retiré quarante débris de l’orbite basse lors de sa première mission.', 7),
(63, 'l-insuline-en-open-source', 'L’insuline en open source', 'https://images.unsplash.com/photo-1614935151651-0bea6508db6b?w=1200&q=80&auto=format&fit=crop', '2032-03-25 00:00:00', 'Un protocole libre qui permet de produire de l’insuline grâce à des levures dans un petit laboratoire hospitalier, pour quelques centimes la dose.

Il a été mis au point par un collectif de biologistes amateurs et de diabétiques.', 7),
(64, 'la-brique-de-terre-crue-imprimee', 'La brique de terre crue imprimée', 'https://images.unsplash.com/photo-1592795694703-24f1814cfb0a?w=1200&q=80&auto=format&fit=crop', '2032-04-29 00:00:00', 'Une imprimante géante qui construit des murs en terre crue extraite sur place, sans cuisson et sans ciment.

Des écoles entières sont sorties de terre en trois semaines au Sénégal et dans le Gers.', 7),
(65, 'les-panneaux-solaires-au-dessus-des-vignes', 'Les panneaux solaires au-dessus des vignes', 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=1200&q=80&auto=format&fit=crop', '2032-06-06 00:00:00', 'Des panneaux solaires mobiles qui protègent les vignes de la grêle et des coups de chaleur, tout en produisant de l’électricité.

Ils pivotent pour laisser passer la lumière quand la plante en a besoin.', 7),
(66, 'le-dossier-medical-libre', 'Le dossier médical libre', 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1200&q=80&auto=format&fit=crop', '2032-07-14 00:00:00', 'Un logiciel libre de dossier médical partagé, conçu avec des soignants, qui fonctionne même sans connexion et appartient aux patients.

Il a remplacé une douzaine de logiciels incompatibles dans les hôpitaux publics.', 7),
(67, 'le-jeu-contre-la-desinformation', 'Le jeu contre la désinformation', 'https://images.unsplash.com/photo-1631519952398-5b1d76b946e8?w=1200&q=80&auto=format&fit=crop', '2032-09-02 00:00:00', 'Un jeu où l’on incarne un fabricant de fausses nouvelles pour apprendre à reconnaître leurs techniques.

Joué dans tous les collèges, il a mesurablement réduit le partage d’articles mensongers chez les élèves.', 7),
(68, 'le-revetement-antigel-inspire-des-grenouilles', 'Le revêtement antigel inspiré des grenouilles', 'https://images.unsplash.com/photo-1496070242169-b672c576566b?w=1200&q=80&auto=format&fit=crop', '2032-10-13 00:00:00', 'Un revêtement inspiré de la peau des grenouilles des bois, qui empêche le givre de se former sur les ailes d’avion et les câbles électriques.

Il supprime l’épandage de produits dégivrants.', 7),
(69, 'le-sonar-a-baleines', 'Le sonar à baleines', 'https://images.unsplash.com/photo-1568430462989-44163eb1752f?w=1200&q=80&auto=format&fit=crop', '2032-11-07 00:00:00', 'Un réseau de bouées qui écoute les chants des baleines et alerte les navires pour qu’ils ralentissent ou changent de cap.

Les collisions ont baissé de 90 % en Méditerranée.', 7),
(70, 'la-carte-citoyenne-des-ilots-de-chaleur', 'La carte citoyenne des îlots de chaleur', 'https://images.unsplash.com/photo-1520052205864-92d242b3a76b?w=1200&q=80&auto=format&fit=crop', '2032-12-11 00:00:00', 'Des milliers de capteurs de température fixés sur des vélos et des balcons cartographient la chaleur rue par rue pendant les canicules.

Les villes s’en servent pour choisir où planter des arbres en priorité.', 7),
(71, 'le-mini-reacteur-a-sels-fondus', 'Le mini-réacteur à sels fondus', 'https://images.unsplash.com/photo-1630142895963-6996ae6b3a5b?w=1200&q=80&auto=format&fit=crop', '2033-01-17 00:00:00', 'Un réacteur nucléaire de la taille d’un conteneur, refroidi par des sels fondus, qui ne peut pas s’emballer et consomme une partie des déchets des centrales classiques.

Son inventeur l’a dessiné pendant vingt ans dans un carnet avant de convaincre un consortium de le construire.', 8),
(72, 'la-retine-artificielle-souple', 'La rétine artificielle souple', 'https://images.unsplash.com/photo-1494869042583-f6c911f04b4c?w=1200&q=80&auto=format&fit=crop', '2033-02-28 00:00:00', 'Un implant de polymère souple posé sur la rétine, qui rend une vision partielle aux personnes atteintes de dégénérescence maculaire.

Les premiers patients ont pu lire de gros caractères pour la première fois depuis dix ans.', 8),
(73, 'la-brique-de-mycelium', 'La brique de mycélium', 'https://images.unsplash.com/photo-1572782132197-79d85a8d16de?w=1200&q=80&auto=format&fit=crop', '2033-03-21 00:00:00', 'Des briques isolantes obtenues en faisant pousser du mycélium de champignon sur de la paille, puis en le séchant. Elles sont légères, ininflammables et compostables.

Une usine de Normandie en produit à partir des pailles de lin de la région.', 8),
(74, 'le-dirigeable-cargo', 'Le dirigeable cargo', 'https://images.unsplash.com/photo-1623257573668-c10b95c45fff?w=1200&q=80&auto=format&fit=crop', '2033-04-25 00:00:00', 'Un dirigeable à hélium capable de transporter soixante tonnes dans des zones sans route ni piste, en consommant dix fois moins qu’un hélicoptère.

Il achemine des pales d’éoliennes et du bois dans les montagnes.', 8),
(75, 'l-optimiseur-de-menus-de-cantine', 'L’optimiseur de menus de cantine', 'https://images.unsplash.com/photo-1656414270935-1dbf52b3bbca?w=1200&q=80&auto=format&fit=crop', '2033-06-04 00:00:00', 'Un logiciel libre qui compose les menus des cantines à partir des produits locaux disponibles, de l’équilibre nutritionnel et de l’empreinte carbone.

Il est utilisé par 3 000 cantines et a doublé la part des produits locaux.', 8),
(76, 'la-licence-libre-des-semences', 'La licence libre des semences', 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=1200&q=80&auto=format&fit=crop', '2033-07-16 00:00:00', 'Une licence juridique qui garantit que les semences paysannes et leurs descendantes restent libres de reproduction et ne peuvent pas être brevetées.

Plus de 4 000 variétés sont désormais protégées par ce statut.', 8),
(77, 'la-fibre-optique-qui-ecoute-la-terre', 'La fibre optique qui écoute la Terre', 'https://images.unsplash.com/photo-1604869515882-4d10fa4b0492?w=1200&q=80&auto=format&fit=crop', '2033-09-08 00:00:00', 'Une technique qui transforme les câbles de fibre optique déjà enterrés en sismographes géants, capables de détecter séismes, glissements de terrain et avalanches.

Elle a permis de prévoir l’effondrement d’une falaise dans les Alpes deux jours à l’avance.', 8),
(78, 'le-jeu-video-de-reeducation', 'Le jeu vidéo de rééducation', 'https://images.unsplash.com/photo-1649751361457-01d3a696c7e6?w=1200&q=80&auto=format&fit=crop', '2033-10-14 00:00:00', 'Un jeu de plateforme contrôlé par les gestes de la main, conçu avec des kinésithérapeutes pour la rééducation après un AVC.

Les patients font en moyenne trois fois plus d’exercices qu’avec les méthodes classiques.', 8),
(79, 'l-aquaculture-en-circuit-ferme', 'L’aquaculture en circuit fermé', 'https://images.unsplash.com/photo-1628859742240-269783f56d17?w=1200&q=80&auto=format&fit=crop', '2033-11-12 00:00:00', 'Une ferme où poissons, algues et coquillages sont élevés ensemble : les déchets des uns nourrissent les autres, sans rejet en mer.

Elle a été installée dans d’anciens bassins ostréicoles du bassin d’Arcachon.', 8),
(80, 'l-autoroute-a-velos-solaire', 'L’autoroute à vélos solaire', 'https://images.unsplash.com/photo-1630047867601-4e32d829486b?w=1200&q=80&auto=format&fit=crop', '2033-12-02 00:00:00', 'Une piste cyclable express de 40 km couverte d’une toiture photovoltaïque qui protège de la pluie et alimente l’éclairage et les bornes de recharge.

Elle relie Lille à Roubaix ; le trafic vélo y a été multiplié par cinq.', 8),
(81, 'le-stockage-par-gravite-dans-les-mines', 'Le stockage par gravité dans les mines', 'https://images.unsplash.com/photo-1639166186119-65a59ce17deb?w=1200&q=80&auto=format&fit=crop', '2034-01-16 00:00:00', 'Des blocs de plusieurs tonnes hissés dans d’anciens puits de mine quand l’électricité est abondante, puis redescendus pour la restituer.

Les anciennes mines du Nord retrouvent une activité, avec des mineurs reconvertis.', 9),
(82, 'l-antivenin-universel', 'L’antivenin universel', 'https://images.unsplash.com/photo-1633081528930-91c8cc07f3d7?w=1200&q=80&auto=format&fit=crop', '2034-02-19 00:00:00', 'Un anticorps de synthèse qui neutralise les venins de la plupart des serpents, sans nécessiter d’identifier l’espèce.

Il peut être conservé sans frigo, ce qui change tout dans les zones rurales tropicales.', 9),
(83, 'l-emballage-comestible', 'L’emballage comestible', 'https://images.unsplash.com/photo-1648587456176-4969b0124b12?w=1200&q=80&auto=format&fit=crop', '2034-03-24 00:00:00', 'Un film alimentaire à base d’algues qui protège les aliments aussi bien que le plastique, et qui peut se manger ou se composter.

Les marchés de Paris l’utilisent pour les fromages et la charcuterie.', 9),
(84, 'le-robot-demineur', 'Le robot démineur', 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200&q=80&auto=format&fit=crop', '2034-04-27 00:00:00', 'Un robot léger qui détecte et neutralise les mines terrestres, assez léger pour ne pas les déclencher.

Il a permis de rendre à l’agriculture des milliers d’hectares dans d’anciennes zones de conflit.', 9),
(85, 'le-climat-dans-le-navigateur', 'Le climat dans le navigateur', 'https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?w=1200&q=80&auto=format&fit=crop', '2034-06-11 00:00:00', 'Un modèle climatique libre qui tourne dans un simple navigateur, et permet à chacun de tester l’effet d’une politique sur le climat de sa région.

Les enseignants de SVT l’utilisent dans tous les lycées.', 9),
(86, 'le-conseil-des-enfants', 'Le conseil des enfants', 'https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1200&q=80&auto=format&fit=crop', '2034-07-21 00:00:00', 'Un conseil consultatif d’enfants de 9 à 14 ans élus dans leurs écoles, qui donne son avis sur toutes les lois concernant l’éducation et l’environnement.

Ses avis ont conduit à modifier deux lois.', 9),
(87, 'l-algue-qui-reduit-le-methane-des-vaches', 'L’algue qui réduit le méthane des vaches', 'https://images.unsplash.com/photo-1596733430284-f7437764b1a9?w=1200&q=80&auto=format&fit=crop', '2034-08-28 00:00:00', 'Une algue rouge cultivée en mer qui, ajoutée en petite quantité à la ration des vaches, réduit de 80 % leurs émissions de méthane.

Elle est cultivée en Bretagne par des conchyliculteurs reconvertis.', 9),
(88, 'le-casque-eeg-a-bas-cout', 'Le casque EEG à bas coût', 'https://images.unsplash.com/photo-1617791160536-598cf32026fb?w=1200&q=80&auto=format&fit=crop', '2034-09-30 00:00:00', 'Un casque d’électroencéphalographie à moins de 200 euros, qui permet aux personnes paralysées de piloter un ordinateur par la pensée.

Ses plans et son logiciel sont libres.', 9),
(89, 'le-recensement-des-insectes-en-realite-augmentee', 'Le recensement des insectes en réalité augmentée', 'https://images.unsplash.com/photo-1633320096252-1d8a4ca50b08?w=1200&q=80&auto=format&fit=crop', '2034-10-22 00:00:00', 'Un jeu sur téléphone où les joueurs photographient les insectes qu’ils croisent ; chaque photo est identifiée et versée aux bases de données scientifiques.

Les joueurs ont signalé la présence d’espèces que l’on croyait disparues de France.', 9),
(90, 'le-train-a-batterie-qui-se-recharge-en-descente', 'Le train à batterie qui se recharge en descente', 'https://images.unsplash.com/photo-1601999007938-f584b47324ac?w=1200&q=80&auto=format&fit=crop', '2034-12-05 00:00:00', 'Un train de montagne qui récupère l’énergie de freinage en descente pour remonter la pente suivante.

Sur la ligne des Cévennes, il produit plus d’électricité qu’il n’en consomme.', 9),
(91, 'la-lampe-a-bacteries-lumineuses', 'La lampe à bactéries lumineuses', 'https://images.unsplash.com/photo-1594814532732-37c265b0dd3c?w=1200&q=80&auto=format&fit=crop', '2035-01-24 00:00:00', 'Des tubes remplis de bactéries marines bioluminescentes qui éclairent sans électricité pendant plusieurs jours.

Elles éclairent désormais certains parcs et jardins la nuit, sans perturber la faune.', 10),
(92, 'la-greffe-de-peau-imprimee', 'La greffe de peau imprimée', 'https://images.unsplash.com/photo-1628372095387-017d1099fc19?w=1200&q=80&auto=format&fit=crop', '2035-02-27 00:00:00', 'Une imprimante portable qui dépose directement sur les brûlures des couches de cellules de peau du patient.

Elle réduit de moitié le temps de guérison des grands brûlés.', 10),
(93, 'le-beton-qui-se-repare-avec-des-bacteries', 'Le béton qui se répare avec des bactéries', 'https://images.unsplash.com/photo-1598092655914-44f06584e31a?w=1200&q=80&auto=format&fit=crop', '2035-04-02 00:00:00', 'Un béton contenant des spores de bactéries qui se réveillent quand l’eau s’infiltre dans une fissure, et la referment en produisant du calcaire.

Il prolonge de plusieurs décennies la durée de vie des ponts.', 10),
(94, 'le-navire-capteur-de-plastique', 'Le navire capteur de plastique', 'https://images.unsplash.com/photo-1621451537084-482c73073a0f?w=1200&q=80&auto=format&fit=crop', '2035-05-06 00:00:00', 'Un navire équipé de barrages flottants qui récupère les plastiques dans les estuaires avant qu’ils n’atteignent l’océan.

Il a été conçu par une jeune ingénieure de 23 ans.', 10),
(95, 'la-banque-de-temps-nationale', 'La banque de temps nationale', 'https://images.unsplash.com/photo-1527525443983-6e60c75fff46?w=1200&q=80&auto=format&fit=crop', '2035-06-14 00:00:00', 'Un système où chaque heure de service rendu à quelqu’un – garde d’enfant, bricolage, cours – vaut une heure de service reçu.

Plus de deux millions de personnes y échangent leur temps.', 10),
(96, 'le-cerf-volant-electrique-de-haute-altitude', 'Le cerf-volant électrique de haute altitude', 'https://images.unsplash.com/photo-1596554817336-19fbecb23705?w=1200&q=80&auto=format&fit=crop', '2035-07-23 00:00:00', 'Un cerf-volant géant qui vole à 500 mètres d’altitude, où le vent est plus régulier, et produit de l’électricité en tirant sur son câble.

Il demande dix fois moins de matériaux qu’une éolienne.', 10),
(97, 'le-telephone-reparable-a-vie', 'Le téléphone réparable à vie', 'https://images.unsplash.com/photo-1611396000732-f8c9a933424f?w=1200&q=80&auto=format&fit=crop', '2035-08-29 00:00:00', 'Un smartphone modulaire dont chaque pièce se remplace avec un simple tournevis, garanti dix ans et mis à jour pendant quinze.

Il est assemblé en France par une coopérative.', 10),
(98, 'l-archeologie-participative-au-lidar', 'L’archéologie participative au lidar', 'https://images.unsplash.com/photo-1513733582371-0adb4dac50f6?w=1200&q=80&auto=format&fit=crop', '2035-09-24 00:00:00', 'Un jeu en ligne où les joueurs examinent des relevés laser des forêts pour repérer d’anciennes constructions cachées sous la végétation.

Ils ont découvert un réseau de villages gaulois dans la forêt de Compiègne.', 10),
(99, 'la-serre-geothermique-de-quartier', 'La serre géothermique de quartier', 'https://images.unsplash.com/photo-1524486361537-8ad15938e1a3?w=1200&q=80&auto=format&fit=crop', '2035-11-04 00:00:00', 'Une serre chauffée par la chaleur du sous-sol qui produit des légumes frais toute l’année pour plusieurs milliers d’habitants.

Elle est gérée par une association de quartier.', 10),
(100, 'le-telepherique-urbain-solaire', 'Le téléphérique urbain solaire', 'https://images.unsplash.com/photo-1539836918214-ad87f6fc3de1?w=1200&q=80&auto=format&fit=crop', '2035-12-10 00:00:00', 'Un téléphérique urbain dont les cabines sont alimentées par des panneaux solaires sur les gares, qui franchit fleuves et voies ferrées.

À Brest et à Toulouse, il a remplacé des milliers de trajets en voiture.', 10),
(101, 'le-centre-de-tri-de-quartier', 'Le centre de tri de quartier', 'https://images.unsplash.com/photo-1653406384710-08688ec6b979?w=1200&q=80&auto=format&fit=crop', '2036-01-12 00:00:00', 'Un petit centre de tri automatisé qui identifie les matériaux par leur signature infrarouge et les trie au niveau du quartier.

Il a permis de recycler sur place 70 % des déchets.', 11),
(102, 'le-moustique-qui-ne-transmet-plus-le-paludisme', 'Le moustique qui ne transmet plus le paludisme', 'https://images.unsplash.com/photo-1635496471665-4e67e0e87399?w=1200&q=80&auto=format&fit=crop', '2036-02-18 00:00:00', 'Des moustiques porteurs d’une bactérie naturelle qui les empêche de transmettre le paludisme et la dengue.

Les cas de dengue ont baissé de 80 % à La Réunion.', 11),
(103, 'la-centrale-osmotique', 'La centrale osmotique', 'https://images.unsplash.com/photo-1657453180495-2c98b76c7d1a?w=1200&q=80&auto=format&fit=crop', '2036-03-27 00:00:00', 'Une centrale qui produit de l’électricité à partir de la différence de salinité entre l’eau douce d’un fleuve et l’eau de mer.

Elle fonctionne jour et nuit dans l’estuaire de la Loire.', 11),
(104, 'la-canopee-de-rue', 'La canopée de rue', 'https://images.unsplash.com/photo-1622521506372-eedbda7f4be7?w=1200&q=80&auto=format&fit=crop', '2036-04-23 00:00:00', 'Des arbres plantés dans des fosses reliées entre elles, qui forment en dix ans une voûte continue au-dessus des rues.

Elle a fait baisser la température de quatre degrés pendant les canicules.', 11),
(105, 'le-processeur-quantique-a-temperature-ambiante', 'Le processeur quantique à température ambiante', 'https://images.unsplash.com/photo-1592659762303-90081d34b277?w=1200&q=80&auto=format&fit=crop', '2036-05-28 00:00:00', 'Un processeur quantique à base de défauts dans le diamant qui fonctionne sans refroidissement extrême.

Il tient dans une baie de serveur ordinaire.', 11),
(106, 'le-registre-public-des-algorithmes', 'Le registre public des algorithmes', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80&auto=format&fit=crop', '2036-06-30 00:00:00', 'Un registre qui publie le code et les règles de tous les algorithmes utilisés par l’administration pour prendre des décisions.

Plusieurs erreurs de calcul des allocations ont ainsi été corrigées.', 11),
(107, 'le-simulateur-de-megafeux', 'Le simulateur de mégafeux', 'https://images.unsplash.com/photo-1615092296061-e2ccfeb2f3d6?w=1200&q=80&auto=format&fit=crop', '2036-08-25 00:00:00', 'Un simulateur qui entraîne les pompiers à la gestion des mégafeux, avec des données de vent, de relief et de végétation réelles.

Il est utilisé par les écoles de pompiers de toute l’Europe.', 11),
(108, 'la-serre-lunaire', 'La serre lunaire', 'https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?w=1200&q=80&auto=format&fit=crop', '2036-09-21 00:00:00', 'Une serre gonflable conçue pour faire pousser des légumes sur la Lune, testée dans une grotte du Vercors.

Elle a déjà produit trois récoltes de radis et de laitues.', 11),
(109, 'l-exosquelette-souple-des-soignants', 'L’exosquelette souple des soignants', 'https://images.unsplash.com/photo-1584432810601-6c7f27d2362b?w=1200&q=80&auto=format&fit=crop', '2036-10-29 00:00:00', 'Une combinaison légère qui soulage le dos des aides-soignants quand ils soulèvent des patients.

Les arrêts de travail pour mal de dos ont baissé de moitié.', 11),
(110, 'le-sel-qui-stocke-la-chaleur-de-l-ete', 'Le sel qui stocke la chaleur de l’été', 'https://images.unsplash.com/photo-1604697976327-4f28ff459803?w=1200&q=80&auto=format&fit=crop', '2036-12-04 00:00:00', 'Un sel qui absorbe la chaleur de l’été en séchant, et la restitue l’hiver quand on l’humidifie.

Il chauffe des maisons sans aucune perte de chaleur pendant le stockage.', 11),
(111, 'la-batterie-en-bois', 'La batterie en bois', 'https://images.unsplash.com/photo-1567080586917-e6ab6aa0df85?w=1200&q=80&auto=format&fit=crop', '2037-01-15 00:00:00', 'Une batterie dont les électrodes sont fabriquées à partir de lignine, un résidu de l’industrie papetière.

Elle est fabriquée dans une ancienne papeterie des Vosges.', 12),
(112, 'l-echographe-de-poche', 'L’échographe de poche', 'https://images.unsplash.com/photo-1654931800911-7a9cfb3b7c17?w=1200&q=80&auto=format&fit=crop', '2037-02-26 00:00:00', 'Une sonde à ultrasons de la taille d’un rasoir électrique qui se branche sur un téléphone.

Les sages-femmes l’utilisent pour suivre les grossesses à domicile.', 12),
(113, 'la-mine-urbaine', 'La mine urbaine', 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=80&auto=format&fit=crop', '2037-03-20 00:00:00', 'Des bactéries qui extraient l’or, le cuivre et les terres rares des cartes électroniques usagées, sans acides ni hautes températures.

Une tonne de vieux téléphones contient plus d’or qu’une tonne de minerai.', 12),
(114, 'la-recharge-des-nappes-phreatiques', 'La recharge des nappes phréatiques', 'https://images.unsplash.com/photo-1538300342682-cf57afb97285?w=1200&q=80&auto=format&fit=crop', '2037-04-28 00:00:00', 'Des bassins d’infiltration qui récupèrent l’eau des crues d’hiver pour recharger les nappes phréatiques.

La nappe de Beauce a retrouvé son niveau des années 1990.', 12),
(115, 'la-democratie-liquide-municipale', 'La démocratie liquide municipale', 'https://images.unsplash.com/photo-1654843722101-53ce666c50de?w=1200&q=80&auto=format&fit=crop', '2037-05-30 00:00:00', 'Un système où chaque habitant peut voter directement sur une décision municipale, ou confier sa voix à quelqu’un en qui il a confiance.

Grenoble a été la première ville à l’utiliser pour son plan local d’urbanisme.', 12),
(116, 'le-satellite-citoyen-de-methane', 'Le satellite citoyen de méthane', 'https://images.unsplash.com/photo-1526666923127-b2970f64b422?w=1200&q=80&auto=format&fit=crop', '2037-06-25 00:00:00', 'Un nanosatellite financé par des milliers de donateurs qui repère les fuites de méthane et publie ses données en accès libre.

Il a permis de colmater plusieurs centaines de fuites de gazoducs.', 12),
(117, 'le-jeu-qui-cartographie-le-cerveau', 'Le jeu qui cartographie le cerveau', 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=1200&q=80&auto=format&fit=crop', '2037-07-29 00:00:00', 'Un jeu où les joueurs suivent le tracé de neurones dans des images de microscopie pour reconstituer le réseau complet d’un cerveau de mouche.

Le réseau complet a été reconstitué en deux ans, au lieu de vingt.', 12),
(118, 'la-voiture-en-chanvre', 'La voiture en chanvre', 'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?w=1200&q=80&auto=format&fit=crop', '2037-09-03 00:00:00', 'Une petite voiture électrique dont la carrosserie est en fibres de chanvre et de lin, deux fois plus légère que l’acier.

Elle est assemblée dans une ancienne usine automobile de Franche-Comté.', 12),
(119, 'la-ferme-d-insectes-pour-poissons', 'La ferme d’insectes pour poissons', 'https://images.unsplash.com/photo-1622082672093-9d287714b657?w=1200&q=80&auto=format&fit=crop', '2037-10-07 00:00:00', 'Des larves de mouches nourries de déchets alimentaires, puis transformées en farine pour l’aquaculture, à la place de la farine de poisson.

Elle évite de pêcher des millions de tonnes de poissons sauvages.', 12),
(120, 'le-bouclier-flottant-des-glaciers', 'Le bouclier flottant des glaciers', 'https://images.unsplash.com/photo-1517032880222-1afedf8c9d0d?w=1200&q=80&auto=format&fit=crop', '2037-11-19 00:00:00', 'Des bâches réfléchissantes et des billes de silice blanche répandues sur les glaciers pour ralentir leur fonte estivale.

Elles ont sauvé la mer de Glace d’un été de fonte record.', 12),
(121, 'le-correctif-du-bug-de-l-an-2038', 'Le correctif du bug de l’an 2038', 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=1200&q=80&auto=format&fit=crop', '2038-01-19 00:00:00', 'Le 19 janvier 2038, les horloges de millions de systèmes informatiques auraient dû revenir en 1901. Une coalition de bénévoles a corrigé le problème dans les logiciels libres pendant dix ans.

Le jour venu, presque rien n’est tombé en panne, et presque personne n’a su pourquoi.', 13),
(122, 'l-organe-cultive-en-bioreacteur', 'L’organe cultivé en bioréacteur', 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=1200&q=80&auto=format&fit=crop', '2038-02-26 00:00:00', 'Un rein cultivé en bioréacteur à partir des cellules du patient, sur une structure d’organe de donneur débarrassée de ses cellules.

Il ne provoque aucun rejet, et les listes d’attente de greffe ont commencé à diminuer.', 13),
(123, 'l-aerogel-de-paille', 'L’aérogel de paille', 'https://images.unsplash.com/photo-1623350970161-e036901672c0?w=1200&q=80&auto=format&fit=crop', '2038-03-24 00:00:00', 'Un isolant ultraléger fabriqué à partir de cellulose de paille, plus efficace que la laine de verre.

Il est fabriqué dans des coopératives agricoles de la Beauce.', 13),
(124, 'la-navette-autonome-rurale', 'La navette autonome rurale', 'https://images.unsplash.com/photo-1451440063999-77a8b2960d2b?w=1200&q=80&auto=format&fit=crop', '2038-04-29 00:00:00', 'Des minibus électriques autonomes à la demande, qui relient les villages aux gares et aux marchés.

Ils ont rendu leur autonomie à des milliers de personnes âgées sans voiture.', 13),
(125, 'la-foret-nourriciere-urbaine', 'La forêt nourricière urbaine', 'https://images.unsplash.com/photo-1597714026720-8f74c62310ba?w=1200&q=80&auto=format&fit=crop', '2038-05-27 00:00:00', 'Des parcs plantés d’arbres fruitiers, d’arbustes à baies et de légumes vivaces en libre-service.

Le parc de la Villette en compte désormais trois hectares.', 13),
(126, 'le-parlement-de-la-loire', 'Le parlement de la Loire', 'https://images.unsplash.com/photo-1649872665887-ab9cbb51e101?w=1200&q=80&auto=format&fit=crop', '2038-06-24 00:00:00', 'La Loire est devenue une entité juridique représentée par un parlement de riverains, de scientifiques et de pêcheurs, qui peut agir en justice en son nom.

Le fleuve a déjà obtenu l’abandon de deux projets de barrage.', 13),
(127, 'le-telescope-de-dix-mille-telephones', 'Le télescope de dix mille téléphones', 'https://images.unsplash.com/photo-1609929986805-6fc98967b2a1?w=1200&q=80&auto=format&fit=crop', '2038-07-30 00:00:00', 'Des milliers de téléphones dont les capteurs photo, synchronisés, forment un télescope géant réparti dans le monde entier.

Il a observé le passage d’un astéroïde que les grands télescopes avaient manqué.', 13),
(128, 'le-jeu-contre-les-bacteries-resistantes', 'Le jeu contre les bactéries résistantes', 'https://images.unsplash.com/photo-1535127022272-dbe7ee35cf33?w=1200&q=80&auto=format&fit=crop', '2038-09-15 00:00:00', 'Un jeu de stratégie où les joueurs conçoivent des combinaisons de molécules pour vaincre des bactéries résistantes aux antibiotiques.

Trois combinaisons proposées par des joueurs sont en essai clinique.', 13),
(129, 'les-membranes-de-dessalement-biologiques', 'Les membranes de dessalement biologiques', 'https://images.unsplash.com/photo-1535868118629-f37bcd69ff59?w=1200&q=80&auto=format&fit=crop', '2038-10-26 00:00:00', 'Des membranes de dessalement intégrant des protéines qui laissent passer uniquement l’eau, deux fois moins gourmandes en énergie.

Elles alimentent l’usine de dessalement de Marseille.', 13),
(130, 'le-recyclage-infini-des-textiles', 'Le recyclage infini des textiles', 'https://images.unsplash.com/photo-1610891015188-5369212db097?w=1200&q=80&auto=format&fit=crop', '2038-12-02 00:00:00', 'Un procédé chimique qui décompose les vêtements usés en fibres neuves, même les mélanges coton-polyester.

Les vêtements usés de toute la France y sont traités.', 13),
(131, 'l-avion-regional-electrique', 'L’avion régional électrique', 'https://images.unsplash.com/photo-1597464524506-cb28023a9adf?w=1200&q=80&auto=format&fit=crop', '2039-01-26 00:00:00', 'Un avion de vingt places à hydrogène et batterie qui relie les villes moyennes sans aucune émission de CO₂.

Il assure les liaisons entre la Corse et le continent.', 14),
(132, 'le-test-sanguin-d-une-goutte', 'Le test sanguin d’une goutte', 'https://images.unsplash.com/photo-1639772823849-6efbd173043c?w=1200&q=80&auto=format&fit=crop', '2039-02-24 00:00:00', 'Un test qui détecte cinquante maladies à partir d’une seule goutte de sang, en vingt minutes.

Il est disponible en pharmacie pour cinq euros.', 14),
(133, 'le-forage-geothermique-au-plasma', 'Le forage géothermique au plasma', 'https://images.unsplash.com/photo-1629540946404-ebe133e99f49?w=1200&q=80&auto=format&fit=crop', '2039-03-30 00:00:00', 'Une foreuse qui vaporise la roche grâce à un plasma, et permet d’atteindre la chaleur du sous-sol à dix kilomètres de profondeur.

La géothermie profonde est devenue possible partout en France.', 14),
(134, 'le-corail-resistant-a-la-chaleur', 'Le corail résistant à la chaleur', 'https://images.unsplash.com/photo-1514907283155-ea5f4094c70c?w=1200&q=80&auto=format&fit=crop', '2039-04-27 00:00:00', 'Des coraux sélectionnés pour résister à des eaux plus chaudes de deux degrés, cultivés en pépinière puis replantés.

Les récifs de Nouvelle-Calédonie ont commencé à se régénérer.', 14),
(135, 'l-atlas-ouvert-du-foncier-agricole', 'L’atlas ouvert du foncier agricole', 'https://images.unsplash.com/photo-1619719826894-89d6c4fd5739?w=1200&q=80&auto=format&fit=crop', '2039-05-25 00:00:00', 'Une carte libre qui recense les terres agricoles disponibles et les agriculteurs qui partent à la retraite, pour faciliter l’installation de jeunes.

Plus de 10 000 fermes ont été transmises grâce à elle.', 14),
(136, 'le-filtre-a-microfibres', 'Le filtre à microfibres', 'https://images.unsplash.com/photo-1626806819282-2c1dc01a5e0c?w=1200&q=80&auto=format&fit=crop', '2039-06-29 00:00:00', 'Un filtre intégré aux machines à laver qui retient les microfibres de plastique avant qu’elles ne rejoignent les rivières.

Il est obligatoire sur toutes les machines vendues en Europe.', 14),
(137, 'les-dix-mille-asteroides', 'Les dix mille astéroïdes', 'https://images.unsplash.com/photo-1594270027562-c3c194953212?w=1200&q=80&auto=format&fit=crop', '2039-07-24 00:00:00', 'Un jeu en ligne où les joueurs repèrent les astéroïdes dans les images des télescopes et calculent leur trajectoire.

Les joueurs ont découvert et nommé dix mille astéroïdes.', 14),
(138, 'l-immeuble-demontable', 'L’immeuble démontable', 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&q=80&auto=format&fit=crop', '2039-09-11 00:00:00', 'Un immeuble conçu pour être démonté et remonté ailleurs, avec des pièces standardisées et des assemblages sans colle.

Il a déjà été déplacé une fois, de Nantes à Angers.', 14),
(139, 'l-indice-de-durabilite-obligatoire', 'L’indice de durabilité obligatoire', 'https://images.unsplash.com/photo-1633265484557-e298493cb162?w=1200&q=80&auto=format&fit=crop', '2039-10-23 00:00:00', 'Une note de durabilité affichée sur tous les produits, qui prend en compte la solidité, la réparabilité et la disponibilité des pièces.

Les produits les moins bien notés ont disparu des rayons en quelques années.', 14),
(140, 'le-nez-electronique-des-vergers', 'Le nez électronique des vergers', 'https://images.unsplash.com/photo-1576179635662-9d1983e97e1e?w=1200&q=80&auto=format&fit=crop', '2039-11-28 00:00:00', 'Un capteur qui détecte les odeurs émises par les arbres malades avant l’apparition des symptômes.

Il a permis de réduire de moitié les traitements dans les vergers.', 14),
(141, 'le-reacteur-a-fusion-compact', 'Le réacteur à fusion compact', 'https://images.unsplash.com/photo-1514771206769-bd41b0138cc0?w=1200&q=80&auto=format&fit=crop', '2040-01-31 00:00:00', 'Un réacteur à fusion de démonstration qui a produit plus d’énergie qu’il n’en a consommé pendant dix minutes.

Il a été construit par une équipe européenne dans un ancien site industriel.', 15),
(142, 'la-desensibilisation-en-une-injection', 'La désensibilisation en une injection', 'https://images.unsplash.com/photo-1611689102192-1f6e0e52df0a?w=1200&q=80&auto=format&fit=crop', '2040-02-26 00:00:00', 'Un traitement qui guérit les allergies au pollen et aux acariens en une seule injection.

Il a été développé à partir des recherches sur les vaccins à ARN.', 15),
(143, 'la-mangrove-plantee-par-robot', 'La mangrove plantée par robot', 'https://images.unsplash.com/photo-1589556183130-530470785fab?w=1200&q=80&auto=format&fit=crop', '2040-03-30 00:00:00', 'Des bateaux robotisés qui plantent des palétuviers sur les côtes, pour protéger les rivages des tempêtes et stocker du carbone.

Ils ont replanté des milliers d’hectares en Guyane.', 15),
(144, 'le-tramway-cargo-nocturne', 'Le tramway-cargo nocturne', 'https://images.unsplash.com/photo-1516900557549-41557d405adf?w=1200&q=80&auto=format&fit=crop', '2040-04-23 00:00:00', 'Des tramways qui livrent les commerces la nuit, quand les voyageurs sont absents.

Ils ont remplacé la moitié des camionnettes de livraison du centre de Strasbourg.', 15),
(145, 'le-biochar-de-cantine', 'Le biochar de cantine', 'https://images.unsplash.com/photo-1527049979667-990f1d0d8e7f?w=1200&q=80&auto=format&fit=crop', '2040-05-28 00:00:00', 'Un four qui transforme les restes alimentaires en charbon végétal, pour enrichir les sols et stocker du carbone pendant des siècles.

Les cantines de Bordeaux l’utilisent pour fertiliser les jardins des écoles.', 15),
(146, 'le-jumeau-numerique-de-la-france', 'Le jumeau numérique de la France', 'https://images.unsplash.com/photo-1476385822777-70eabacbd41f?w=1200&q=80&auto=format&fit=crop', '2040-06-25 00:00:00', 'Une maquette numérique libre de tout le territoire, qui permet de simuler l’effet d’un projet d’aménagement sur le climat, l’eau et la circulation.

Elle a été construite par des milliers de contributeurs bénévoles.', 15),
(147, 'le-bureau-de-vote-itinerant', 'Le bureau de vote itinérant', 'https://images.unsplash.com/photo-1582037080032-5d234b9dbc7a?w=1200&q=80&auto=format&fit=crop', '2040-07-30 00:00:00', 'Un camion aménagé en bureau de vote qui se rend dans les villages isolés, les maisons de retraite et les hôpitaux.

La participation a augmenté de dix points dans les zones rurales.', 15),
(148, 'la-ferme-virtuelle-des-agriculteurs', 'La ferme virtuelle des agriculteurs', 'https://images.unsplash.com/photo-1571509107684-7e3034a90012?w=1200&q=80&auto=format&fit=crop', '2040-09-24 00:00:00', 'Un simulateur où les agriculteurs testent pendant plusieurs saisons virtuelles le passage à l’agroécologie, avant de l’appliquer sur leur ferme.

Plus de 30 000 fermes ont changé de pratiques après y avoir joué.', 15),
(149, 'le-ciment-de-coquillages', 'Le ciment de coquillages', 'https://images.unsplash.com/photo-1650012332958-2aa054c850ff?w=1200&q=80&auto=format&fit=crop', '2040-10-28 00:00:00', 'Un ciment fabriqué à partir de coquilles d’huîtres et de moules, sans cuisson.

Il recycle les coquilles de toute la filière ostréicole.', 15),
(150, 'les-ultrasons-contre-parkinson', 'Les ultrasons contre Parkinson', 'https://images.unsplash.com/photo-1644648479153-2a3dbee76212?w=1200&q=80&auto=format&fit=crop', '2040-12-01 00:00:00', 'Un traitement par ultrasons focalisés qui réduit les tremblements de la maladie de Parkinson sans opération chirurgicale.

Il est pratiqué en ambulatoire, en une heure.', 15),
(151, 'la-centrale-solaire-spatiale', 'La centrale solaire spatiale', 'https://images.unsplash.com/photo-1454789548928-9efd52dc4031?w=1200&q=80&auto=format&fit=crop', '2041-01-22 00:00:00', 'Un satellite démonstrateur qui capte l’énergie solaire en orbite et la transmet au sol par micro-ondes.

Il alimente en continu un petit village des Pyrénées.', 16),
(152, 'la-plante-qui-recolte-le-nickel', 'La plante qui récolte le nickel', 'https://images.unsplash.com/photo-1618813690183-c8a0e5de80f0?w=1200&q=80&auto=format&fit=crop', '2041-02-25 00:00:00', 'Des plantes qui accumulent les métaux du sol dans leurs feuilles, que l’on récolte et brûle pour en extraire le nickel.

Elles dépolluent les anciens sites miniers tout en produisant des métaux.', 16),
(153, 'le-pansement-qui-repare-les-nerfs', 'Le pansement qui répare les nerfs', 'https://images.unsplash.com/photo-1640876777002-badf6aee5bcc?w=1200&q=80&auto=format&fit=crop', '2041-03-26 00:00:00', 'Un pansement de gel qui guide la repousse des nerfs sectionnés.

Des patients ont retrouvé l’usage de leur main après un accident.', 16),
(154, 'la-voiture-partagee-de-village', 'La voiture partagée de village', 'https://images.unsplash.com/photo-1647184223407-ef8273a6822c?w=1200&q=80&auto=format&fit=crop', '2041-04-24 00:00:00', 'Une coopérative qui gère une flotte de voitures électriques partagées entre les habitants d’un village.

Elle évite à chaque foyer d’avoir deux voitures.', 16),
(155, 'le-traducteur-des-langues-en-danger', 'Le traducteur des langues en danger', 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=1200&q=80&auto=format&fit=crop', '2041-05-29 00:00:00', 'Un traducteur libre entraîné avec les derniers locuteurs de langues menacées, pour les transmettre aux jeunes générations.

Il a été conçu pour l’occitan, le breton et le basque.', 16),
(156, 'la-batterie-de-basalte', 'La batterie de basalte', 'https://images.unsplash.com/photo-1646602141523-5f1ca4361ee7?w=1200&q=80&auto=format&fit=crop', '2041-06-30 00:00:00', 'Un silo de pierres de basalte qui stocke la chaleur produite par les panneaux solaires de l’été, pour chauffer un quartier l’hiver.

Il chauffe un quartier entier de Clermont-Ferrand.', 16),
(157, 'le-jeu-de-diplomatie-climatique', 'Le jeu de diplomatie climatique', 'https://images.unsplash.com/photo-1628062699790-7c45262b82b4?w=1200&q=80&auto=format&fit=crop', '2041-08-26 00:00:00', 'Un jeu de rôle où les délégations des États négocient une réduction des émissions, utilisé pour former les diplomates.

Il a été utilisé lors de la préparation de plusieurs conférences sur le climat.', 16),
(158, 'le-recyclage-des-filets-de-peche', 'Le recyclage des filets de pêche', 'https://images.unsplash.com/photo-1507124441518-c9584b9dc520?w=1200&q=80&auto=format&fit=crop', '2041-10-15 00:00:00', 'Un navire-usine qui récupère les filets de pêche abandonnés et les transforme en granulés de nylon.

Il a récupéré 1 200 tonnes de filets en Méditerranée.', 16),
(159, 'l-attelle-qui-se-resserre-seule', 'L’attelle qui se resserre seule', 'https://images.unsplash.com/photo-1597764690523-15bea4c581c9?w=1200&q=80&auto=format&fit=crop', '2041-11-20 00:00:00', 'Une attelle imprimée en matériau à mémoire de forme, qui se resserre doucement au rythme de la guérison.

Elle évite les rendez-vous de contrôle.', 16),
(160, 'le-ble-qui-fixe-l-azote', 'Le blé qui fixe l’azote', 'https://images.unsplash.com/photo-1565203977118-1f6ed2f80479?w=1200&q=80&auto=format&fit=crop', '2041-12-09 00:00:00', 'Un blé capable, comme les légumineuses, de s’associer à des bactéries du sol pour capter l’azote de l’air.

Il réduit de moitié les besoins en engrais azotés.', 16),
(161, 'le-dome-agricole-saharien', 'Le dôme agricole saharien', 'https://images.unsplash.com/photo-1489573280374-2e193c63726c?w=1200&q=80&auto=format&fit=crop', '2042-01-23 00:00:00', 'Une serre qui utilise l’eau de mer et le soleil pour refroidir et humidifier l’air, et faire pousser des légumes dans le désert.

Elle produit des tomates en plein Sahara.', 17),
(162, 'le-medicament-qui-fait-repousser-les-dents', 'Le médicament qui fait repousser les dents', 'https://images.unsplash.com/photo-1606811971618-4486d14f3f99?w=1200&q=80&auto=format&fit=crop', '2042-02-26 00:00:00', 'Un anticorps qui réactive le développement des bourgeons dentaires, et permet de faire repousser une dent perdue.

Les premiers essais ont été menés sur des enfants nés sans certaines dents.', 17),
(163, 'l-ia-frugale', 'L’IA frugale', 'https://images.unsplash.com/photo-1580584126903-c17d41830450?w=1200&q=80&auto=format&fit=crop', '2042-03-31 00:00:00', 'Des modèles d’intelligence artificielle qui tournent sur des microcontrôleurs à quelques euros, alimentés par une pile.

Ils surveillent les cultures et les rivières sans connexion.', 17),
(164, 'le-ballon-de-surveillance-des-feux', 'Le ballon de surveillance des feux', 'https://images.unsplash.com/photo-1497531551184-06b252e1bee1?w=1200&q=80&auto=format&fit=crop', '2042-04-28 00:00:00', 'Des ballons stratosphériques qui détectent les départs de feu en quelques minutes.

Ils ont réduit de moitié la surface brûlée dans le Var.', 17),
(165, 'le-bois-transparent', 'Le bois transparent', 'https://images.unsplash.com/photo-1521459467264-802e2ef3141f?w=1200&q=80&auto=format&fit=crop', '2042-06-23 00:00:00', 'Un bois dont on retire la lignine pour le rendre transparent, plus isolant et plus solide que le verre.

Il remplace le verre des fenêtres.', 17),
(166, 'la-loi-ecrite-en-commun', 'La loi écrite en commun', 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200&q=80&auto=format&fit=crop', '2042-07-28 00:00:00', 'Une plateforme où citoyens et députés écrivent ensemble les lois, article par article.

La loi sur l’eau a été rédigée avec 50 000 contributeurs.', 17),
(167, 'le-jeu-des-rivieres-enterrees', 'Le jeu des rivières enterrées', 'https://images.unsplash.com/photo-1623411902459-d1f809a0908d?w=1200&q=80&auto=format&fit=crop', '2042-08-27 00:00:00', 'Un jeu d’enquête où les joueurs retrouvent les rivières recouvertes par les villes à partir de cartes anciennes.

Lyon a remis à ciel ouvert deux rivières retrouvées par les joueurs.', 17),
(168, 'la-station-d-epuration-qui-fait-de-l-engrais', 'La station d’épuration qui fait de l’engrais', 'https://images.unsplash.com/photo-1615529328331-f8917597711f?w=1200&q=80&auto=format&fit=crop', '2042-09-29 00:00:00', 'Une station d’épuration qui récupère l’azote et le phosphore des eaux usées pour en faire des engrais.

Elle couvre les besoins en engrais de toute une région agricole.', 17),
(169, 'le-sous-marin-oceanographe-a-voile', 'Le sous-marin océanographe à voile', 'https://images.unsplash.com/photo-1498623116890-37e912163d5d?w=1200&q=80&auto=format&fit=crop', '2042-11-24 00:00:00', 'Un drone qui navigue en surface grâce à une voile et plonge pour mesurer la température et la chimie des océans.

Une flotte de cent drones surveille l’Atlantique Nord.', 17),
(170, 'la-gare-atelier-de-velos', 'La gare-atelier de vélos', 'https://images.unsplash.com/photo-1607109120350-b0adef8aa4db?w=1200&q=80&auto=format&fit=crop', '2042-12-14 00:00:00', 'Des ateliers de réparation de vélos installés dans les gares, avec pièces de réemploi.

On peut y laisser son vélo le matin et le récupérer réparé le soir.', 17),
(171, 'le-premier-kilowattheure-de-fusion-sur-le-reseau', 'Le premier kilowattheure de fusion sur le réseau', 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=1200&q=80&auto=format&fit=crop', '2043-01-18 00:00:00', 'Pour la première fois, de l’électricité produite par fusion nucléaire a été injectée sur le réseau électrique.

L’événement a été suivi en direct par des millions de personnes.', 18),
(172, 'la-therapie-genique-en-une-dose', 'La thérapie génique en une dose', 'https://images.unsplash.com/photo-1633167606207-d840b5070fc2?w=1200&q=80&auto=format&fit=crop', '2043-02-22 00:00:00', 'Un traitement en une seule injection qui guérit la drépanocytose, pour un coût accessible aux pays les plus touchés.

Il a été développé par un consortium public, sans brevet.', 18),
(173, 'l-enzyme-qui-recycle-le-nylon', 'L’enzyme qui recycle le nylon', 'https://images.unsplash.com/photo-1615486172027-23610c38d3a8?w=1200&q=80&auto=format&fit=crop', '2043-03-27 00:00:00', 'Une enzyme qui décompose le nylon en ses composants de base, pour en fabriquer à nouveau.

Elle recycle les collants, les filets et les tapis.', 18),
(174, 'le-reseau-d-alerte-des-forets', 'Le réseau d’alerte des forêts', 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1200&q=80&auto=format&fit=crop', '2043-04-25 00:00:00', 'Des capteurs posés sur les arbres qui mesurent l’humidité, la sève et le stress hydrique, pour anticiper les dépérissements et les incendies.

Les forestiers peuvent intervenir avant que les arbres ne meurent.', 18),
(175, 'la-ville-sans-feux-rouges', 'La ville sans feux rouges', 'https://images.unsplash.com/photo-1623173651777-e013ac17e563?w=1200&q=80&auto=format&fit=crop', '2043-05-30 00:00:00', 'Une ville où les carrefours sont gérés par la priorité aux piétons et aux vélos, avec des voitures limitées à 20 km/h.

Les accidents mortels ont disparu.', 18),
(176, 'le-senat-tire-au-sort', 'Le Sénat tiré au sort', 'https://images.unsplash.com/photo-1603119761708-9252f043c139?w=1200&q=80&auto=format&fit=crop', '2043-06-27 00:00:00', 'La moitié des sénateurs est désormais tirée au sort parmi les citoyens, pour un mandat unique de trois ans.

Le Sénat est devenu la chambre la plus populaire du pays.', 18),
(177, 'la-restauration-des-recifs-en-realite-virtuelle', 'La restauration des récifs en réalité virtuelle', 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=1200&q=80&auto=format&fit=crop', '2043-08-29 00:00:00', 'Un jeu en réalité virtuelle où les joueurs pilotent à distance des robots qui replantent des coraux.

Des milliers de joueurs ont replanté des récifs dans le Pacifique.', 18),
(178, 'la-soie-d-araignee-synthetique', 'La soie d’araignée synthétique', 'https://images.unsplash.com/photo-1604149370100-2cf3be3bc845?w=1200&q=80&auto=format&fit=crop', '2043-09-24 00:00:00', 'Une fibre fabriquée par des levures qui produisent les protéines de la soie d’araignée, plus solide que l’acier.

Elle sert à fabriquer des cordes, des vêtements et des fils chirurgicaux.', 18),
(179, 'le-funiculaire-de-fret-alpin', 'Le funiculaire de fret alpin', 'https://images.unsplash.com/photo-1521292270410-a8c4d716d518?w=1200&q=80&auto=format&fit=crop', '2043-10-30 00:00:00', 'Un funiculaire qui transporte les marchandises vers les stations de montagne, et produit de l’électricité en descente.

Il a remplacé les camions sur les routes de montagne.', 18),
(180, 'l-essaim-cartographe-des-abysses', 'L’essaim cartographe des abysses', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80&auto=format&fit=crop', '2043-12-07 00:00:00', 'Un essaim de cent petits robots sous-marins qui cartographient ensemble les fonds marins.

Ils ont découvert de nouvelles espèces dans les fosses de l’Atlantique.', 18),
(181, 'le-coeur-bioartificiel', 'Le cœur bioartificiel', 'https://images.unsplash.com/photo-1623134915837-d2fdb4f59035?w=1200&q=80&auto=format&fit=crop', '2044-01-21 00:00:00', 'Un cœur artificiel recouvert de cellules du patient, qui ne nécessite pas de traitement anti-rejet.

Il permet d’attendre une greffe sans limite de temps.', 19),
(182, 'le-toit-qui-chauffe-l-hiver-et-refroidit-l-ete', 'Le toit qui chauffe l’hiver et refroidit l’été', 'https://images.unsplash.com/photo-1587061633437-187ac80e8e7a?w=1200&q=80&auto=format&fit=crop', '2044-02-25 00:00:00', 'Un revêtement de toiture qui change de propriétés selon la température : il absorbe la chaleur en hiver et la renvoie en été.

Il réduit de 30 % la consommation de chauffage et de climatisation.', 19),
(183, 'la-foret-de-kelp', 'La forêt de kelp', 'https://images.unsplash.com/photo-1642702020687-1a20c70c00fb?w=1200&q=80&auto=format&fit=crop', '2044-03-28 00:00:00', 'Des forêts d’algues géantes cultivées en mer, qui stockent du carbone et servent d’abri aux poissons.

Elles couvrent 10 000 hectares au large de la Bretagne.', 19),
(184, 'l-autoroute-electrique-a-induction', 'L’autoroute électrique à induction', 'https://images.unsplash.com/photo-1494783367193-149034c05e8f?w=1200&q=80&auto=format&fit=crop', '2044-04-29 00:00:00', 'Des bobines enterrées sous les autoroutes qui rechargent les camions électriques pendant qu’ils roulent.

L’A7 est équipée sur toute sa longueur.', 19),
(185, 'le-moulin-a-farine-solaire', 'Le moulin à farine solaire', 'https://images.unsplash.com/photo-1653966877135-878fc483877c?w=1200&q=80&auto=format&fit=crop', '2044-05-30 00:00:00', 'Un moulin de village alimenté par l’énergie solaire, qui permet aux paysans boulangers de moudre leur propre blé.

Plus de 500 moulins ont été installés.', 19),
(186, 'la-bibliotheque-scientifique-libre', 'La bibliothèque scientifique libre', 'https://images.unsplash.com/photo-1568667256549-094345857637?w=1200&q=80&auto=format&fit=crop', '2044-07-01 00:00:00', 'Une archive publique qui rend accessibles gratuitement tous les articles scientifiques financés par de l’argent public.

Elle compte plus de cent millions d’articles.', 19),
(187, 'la-constitution-revisee-par-un-jury-citoyen', 'La constitution révisée par un jury citoyen', 'https://images.unsplash.com/photo-1593115057322-e94b77572f20?w=1200&q=80&auto=format&fit=crop', '2044-08-30 00:00:00', 'Un jury de mille citoyens tirés au sort a proposé une révision de la Constitution, approuvée par référendum.

Elle reconnaît le droit à un environnement sain.', 19),
(188, 'le-simulateur-de-crise-sanitaire', 'Le simulateur de crise sanitaire', 'https://images.unsplash.com/photo-1517120026326-d87759a7b63b?w=1200&q=80&auto=format&fit=crop', '2044-09-28 00:00:00', 'Un jeu de gestion où les joueurs gèrent une épidémie fictive : vaccins, hôpitaux, confinements.

Il est utilisé pour former les élus et les hauts fonctionnaires.', 19),
(189, 'le-robot-desherbeur-laser', 'Le robot désherbeur laser', 'https://images.unsplash.com/photo-1627920769842-6887c6df05ca?w=1200&q=80&auto=format&fit=crop', '2044-10-29 00:00:00', 'Un robot qui détecte les mauvaises herbes et les détruit avec un rayon laser, sans herbicide.

Il est partagé entre plusieurs fermes en coopérative.', 19),
(190, 'l-archive-des-inventions-du-futur', 'L’archive des inventions du futur', 'https://images.unsplash.com/photo-1506606401543-2e73709cebb4?w=1200&q=80&auto=format&fit=crop', '2044-12-04 00:00:00', 'Un site web participatif, codé en une nuit par des étudiants, qui recense les inventions de l’avenir sur une frise chronologique.

Il est devenu une référence pour les chercheurs qui veulent savoir ce que l’on imaginait de leur travail.', 19),
(191, 'le-cable-orbital-de-demonstration', 'Le câble orbital de démonstration', 'https://images.unsplash.com/photo-1517976487492-5750f3195933?w=1200&q=80&auto=format&fit=crop', '2045-01-15 00:00:00', 'Un câble de nanotubes de carbone de cent kilomètres déroulé depuis un satellite, premier pas vers un ascenseur spatial.

Il a permis de hisser une charge d’un kilogramme.', 20),
(192, 'le-vaccin-universel-contre-la-grippe', 'Le vaccin universel contre la grippe', 'https://images.unsplash.com/photo-1611694449252-02453c27856a?w=1200&q=80&auto=format&fit=crop', '2045-02-28 00:00:00', 'Un vaccin qui cible les parties du virus qui ne changent pas, et protège contre toutes les souches de grippe.

Une seule injection protège pendant dix ans.', 20),
(193, 'le-plastique-qui-se-degrade-sur-commande', 'Le plastique qui se dégrade sur commande', 'https://images.unsplash.com/photo-1597348989645-46b190ce4918?w=1200&q=80&auto=format&fit=crop', '2045-03-30 00:00:00', 'Un plastique qui reste stable pendant son utilisation, puis se décompose en quelques jours sous une lumière ultraviolette.

Il est utilisé pour les emballages alimentaires.', 20),
(194, 'le-quartier-flottant-de-saint-nazaire', 'Le quartier flottant de Saint-Nazaire', 'https://images.unsplash.com/photo-1587675466622-da38dbaab624?w=1200&q=80&auto=format&fit=crop', '2045-04-29 00:00:00', 'Un quartier de logements flottants, conçu pour s’adapter à la montée des eaux.

Il accueille 3 000 habitants.', 20),
(195, 'l-hydrogene-blanc-de-lorraine', 'L’hydrogène blanc de Lorraine', 'https://images.unsplash.com/photo-1516937941344-00b4e0337589?w=1200&q=80&auto=format&fit=crop', '2045-05-28 00:00:00', 'L’exploitation d’un gisement d’hydrogène naturel découvert dans le sous-sol lorrain.

Il alimente les aciéries de la région.', 20),
(196, 'la-vigne-du-climat-de-2080', 'La vigne du climat de 2080', 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=1200&q=80&auto=format&fit=crop', '2045-06-26 00:00:00', 'Des cépages sélectionnés pour résister à la chaleur et à la sécheresse prévues pour la fin du siècle.

Ils ont été plantés en Bourgogne et dans le Bordelais.', 20),
(197, 'la-traduction-cerveau-texte-non-invasive', 'La traduction cerveau-texte non invasive', 'https://images.unsplash.com/photo-1572625259782-94ac200efcdb?w=1200&q=80&auto=format&fit=crop', '2045-08-27 00:00:00', 'Un casque qui traduit en texte les pensées des personnes privées de parole, sans implant.

Il redonne la parole aux personnes atteintes de la maladie de Charcot.', 20),
(198, 'le-simulateur-de-budget-national', 'Le simulateur de budget national', 'https://images.unsplash.com/photo-1611125832047-1d7ad1e8e48f?w=1200&q=80&auto=format&fit=crop', '2045-09-30 00:00:00', 'Un jeu en ligne où chaque citoyen peut construire le budget de l’État et voir les conséquences de ses choix.

Les propositions des joueurs sont présentées chaque année au Parlement.', 20),
(199, 'l-asphalte-autocicatrisant', 'L’asphalte autocicatrisant', 'https://images.unsplash.com/photo-1571035330093-fd93f6321a7b?w=1200&q=80&auto=format&fit=crop', '2045-10-28 00:00:00', 'Un asphalte qui contient des fibres d’acier : un passage d’induction fait fondre le bitume et referme les fissures.

Il double la durée de vie des routes.', 20),
(200, 'la-capture-du-co2-par-l-ocean', 'La capture du CO₂ par l’océan', 'https://images.unsplash.com/photo-1468581264429-2548ef9eb732?w=1200&q=80&auto=format&fit=crop', '2045-12-02 00:00:00', 'Une station en mer qui extrait le CO₂ dissous dans l’eau par électrolyse, pour que l’océan en absorbe à nouveau.

Elle retire 10 000 tonnes de CO₂ par an.', 20),
(201, 'la-centrale-a-fusion-de-la-vallee-du-rhone', 'La centrale à fusion de la vallée du Rhône', 'https://images.unsplash.com/photo-1578776349090-de61da00ff1a?w=1200&q=80&auto=format&fit=crop', '2046-01-27 00:00:00', 'La première centrale à fusion commerciale, installée sur un ancien site nucléaire.

Elle alimente trois millions de foyers.', 21),
(202, 'la-regeneration-de-la-moelle-epiniere', 'La régénération de la moelle épinière', 'https://images.unsplash.com/photo-1616012480717-fd9867059ca0?w=1200&q=80&auto=format&fit=crop', '2046-02-26 00:00:00', 'Un traitement associant cellules souches et stimulation électrique, qui permet à des patients paralysés de remarcher.

Les premiers patients ont fait leurs premiers pas après deux ans de rééducation.', 21),
(203, 'la-photosynthese-augmentee', 'La photosynthèse augmentée', 'https://images.unsplash.com/photo-1568832359672-e36cf5d74f54?w=1200&q=80&auto=format&fit=crop', '2046-03-30 00:00:00', 'Des plantes dont la photosynthèse a été optimisée pour produire 40 % de plus avec la même quantité d’eau et d’engrais.

Elles ont été développées par un consortium public international.', 21),
(204, 'la-capsule-a-basse-pression-lyon-turin', 'La capsule à basse pression Lyon–Turin', 'https://images.unsplash.com/photo-1530212486532-d957d9c01d3e?w=1200&q=80&auto=format&fit=crop', '2046-04-28 00:00:00', 'Une capsule qui circule dans un tube à basse pression à 600 km/h dans le tunnel Lyon–Turin.

Le trajet dure 30 minutes.', 21),
(205, 'la-memoire-holographique-millenaire', 'La mémoire holographique millénaire', 'https://images.unsplash.com/photo-1521133573892-e44906baee46?w=1200&q=80&auto=format&fit=crop', '2046-05-27 00:00:00', 'Un support de stockage en quartz gravé par laser, capable de conserver des données pendant un million d’années.

Il contient une copie de toute la Wikipédia et des archives nationales.', 21),
(206, 'le-recycleur-universel', 'Le recycleur universel', 'https://images.unsplash.com/photo-1635605007233-f89705544846?w=1200&q=80&auto=format&fit=crop', '2046-06-30 00:00:00', 'Une usine qui sépare tous les déchets ménagers en matériaux purs, réutilisables à l’infini.

La première usine a été inaugurée à Lyon.', 21),
(207, 'l-assemblee-citoyenne-mondiale-du-climat', 'L’assemblée citoyenne mondiale du climat', 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&q=80&auto=format&fit=crop', '2046-08-26 00:00:00', 'Une assemblée de mille citoyens tirés au sort dans tous les pays, dont les propositions ont été adoptées lors d’une conférence mondiale sur le climat.

C’est la première fois que des citoyens participent directement à une négociation internationale.', 21),
(208, 'le-million-de-joueurs-contre-alzheimer', 'Le million de joueurs contre Alzheimer', 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?w=1200&q=80&auto=format&fit=crop', '2046-09-29 00:00:00', 'Un jeu en ligne où un million de joueurs ont conçu ensemble une molécule contre la maladie d’Alzheimer.

Elle est en phase finale d’essai clinique.', 21),
(209, 'l-observatoire-sous-marin-mondial', 'L’observatoire sous-marin mondial', 'https://images.unsplash.com/photo-1530053969600-caed2596d242?w=1200&q=80&auto=format&fit=crop', '2046-10-29 00:00:00', 'Un réseau d’observatoires sur le fond des océans qui mesure en continu le climat, la vie marine et les séismes.

Ses données sont accessibles à tous.', 21),
(210, 'la-sonde-vers-europe-construite-par-des-lyceens', 'La sonde vers Europe construite par des lycéens', 'https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=1200&q=80&auto=format&fit=crop', '2046-12-03 00:00:00', 'Une petite sonde conçue et assemblée par des lycéens de toute l’Europe, en route vers Europe, la lune glacée de Jupiter.

Elle arrivera en 2052.', 21);

INSERT INTO `inventions_thematiques` (`invention_id`, `thematique_id`) VALUES
(1, 12),
(1, 7),
(2, 7),
(2, 5),
(3, 10),
(3, 7),
(4, 2),
(4, 12),
(5, 8),
(5, 5),
(6, 9),
(6, 7),
(7, 3),
(8, 4),
(8, 8),
(9, 7),
(9, 12),
(10, 10),
(10, 5),
(11, 7),
(11, 12),
(12, 3),
(12, 2),
(13, 8),
(14, 10),
(14, 9),
(15, 2),
(15, 8),
(16, 7),
(16, 9),
(17, 12),
(18, 11),
(18, 12),
(19, 4),
(19, 9),
(20, 8),
(20, 5),
(21, 11),
(22, 11),
(22, 7),
(23, 2),
(23, 7),
(24, 12),
(25, 9),
(25, 7),
(26, 3),
(26, 2),
(27, 8),
(27, 5),
(28, 10),
(29, 4),
(29, 11),
(30, 7),
(31, 12),
(31, 5),
(32, 8),
(33, 10),
(33, 9),
(33, 12),
(34, 2),
(35, 11),
(35, 7),
(36, 12),
(36, 11),
(37, 3),
(37, 1),
(38, 8),
(38, 2),
(39, 4),
(39, 7),
(40, 9),
(40, 12),
(41, 7),
(42, 8),
(43, 2),
(43, 7),
(43, 9),
(44, 9),
(45, 10),
(46, 3),
(46, 1),
(46, 2),
(47, 10),
(47, 11),
(48, 8),
(49, 4),
(49, 11),
(50, 12),
(51, 7),
(51, 12),
(52, 12),
(52, 8),
(53, 7),
(53, 5),
(54, 2),
(54, 6),
(55, 9),
(56, 11),
(56, 8),
(57, 8),
(57, 9),
(58, 3),
(59, 8),
(59, 5),
(60, 4),
(60, 10),
(61, 7),
(61, 6),
(62, 11),
(63, 8),
(63, 2),
(64, 12),
(64, 9),
(65, 7),
(65, 10),
(66, 2),
(66, 8),
(67, 4),
(67, 2),
(67, 1),
(68, 12),
(69, 11),
(70, 9),
(70, 2),
(71, 7),
(71, 6),
(72, 8),
(73, 12),
(73, 10),
(74, 9),
(74, 11),
(75, 10),
(75, 2),
(76, 10),
(76, 3),
(77, 6),
(77, 2),
(78, 4),
(78, 8),
(79, 11),
(79, 10),
(80, 9),
(80, 7),
(81, 7),
(82, 8),
(83, 12),
(83, 10),
(84, 5),
(85, 2),
(85, 7),
(86, 3),
(87, 11),
(87, 10),
(88, 8),
(88, 2),
(89, 4),
(89, 10),
(90, 9),
(90, 7),
(91, 7),
(91, 6),
(92, 8),
(93, 12),
(94, 11),
(94, 12),
(95, 3),
(95, 1),
(96, 7),
(96, 11),
(97, 2),
(97, 12),
(98, 4),
(98, 6),
(99, 10),
(99, 7),
(100, 9),
(101, 12),
(101, 2),
(102, 8),
(102, 6),
(103, 7),
(103, 11),
(104, 9),
(104, 10),
(105, 2),
(105, 6),
(106, 3),
(106, 2),
(106, 1),
(107, 4),
(107, 7),
(108, 11),
(108, 10),
(109, 8),
(109, 5),
(110, 7),
(110, 12),
(111, 7),
(111, 12),
(112, 8),
(112, 2),
(113, 12),
(114, 10),
(114, 7),
(115, 3),
(115, 2),
(116, 11),
(116, 7),
(117, 4),
(117, 6),
(118, 9),
(118, 12),
(119, 10),
(120, 7),
(120, 11),
(121, 2),
(122, 8),
(123, 12),
(123, 7),
(124, 9),
(124, 2),
(125, 10),
(125, 9),
(126, 3),
(126, 1),
(126, 11),
(127, 11),
(127, 2),
(128, 4),
(128, 8),
(129, 11),
(129, 12),
(130, 12),
(131, 9),
(131, 7),
(132, 8),
(133, 7),
(134, 11),
(134, 6),
(135, 10),
(135, 2),
(135, 3),
(136, 12),
(136, 11),
(137, 4),
(137, 11),
(138, 9),
(138, 12),
(139, 3),
(139, 12),
(140, 10),
(140, 5),
(141, 7),
(141, 6),
(142, 8),
(143, 11),
(143, 10),
(144, 9),
(145, 10),
(145, 7),
(146, 2),
(146, 9),
(147, 3),
(148, 4),
(148, 10),
(149, 12),
(149, 11),
(150, 8),
(150, 6),
(151, 11),
(151, 7),
(152, 10),
(152, 12),
(153, 8),
(154, 9),
(154, 3),
(155, 2),
(155, 6),
(156, 7),
(156, 9),
(157, 4),
(157, 3),
(157, 7),
(158, 11),
(158, 12),
(159, 12),
(159, 8),
(160, 10),
(160, 6),
(161, 10),
(161, 7),
(162, 8),
(163, 2),
(163, 7),
(164, 11),
(164, 7),
(165, 12),
(165, 7),
(166, 3),
(166, 2),
(167, 4),
(167, 9),
(168, 10),
(168, 12),
(169, 11),
(170, 9),
(170, 12),
(171, 7),
(171, 6),
(172, 8),
(173, 12),
(174, 7),
(174, 10),
(175, 9),
(175, 2),
(176, 3),
(176, 1),
(177, 4),
(177, 11),
(178, 12),
(179, 9),
(179, 7),
(180, 11),
(180, 2),
(181, 8),
(182, 12),
(182, 7),
(183, 11),
(183, 7),
(184, 9),
(184, 7),
(185, 10),
(185, 7),
(186, 2),
(186, 6),
(187, 3),
(188, 4),
(188, 8),
(189, 10),
(189, 5),
(190, 2),
(190, 4),
(191, 11),
(191, 6),
(192, 8),
(193, 12),
(194, 9),
(194, 11),
(195, 7),
(196, 10),
(196, 6),
(197, 8),
(197, 2),
(198, 4),
(198, 3),
(199, 12),
(199, 9),
(200, 11),
(200, 7),
(201, 7),
(202, 8),
(203, 10),
(203, 6),
(204, 9),
(205, 2),
(205, 6),
(206, 12),
(207, 3),
(207, 7),
(208, 4),
(208, 8),
(209, 11),
(210, 11),
(210, 6);

INSERT INTO `inventions_inventeurs` (`invention_id`, `inventeur_id`) VALUES
(1, 6),
(2, 1),
(3, 9),
(4, 2),
(4, 5),
(5, 10),
(6, 8),
(7, 3),
(8, 4),
(8, 10),
(9, 6),
(10, 9),
(11, 1),
(12, 3),
(12, 2),
(13, 10),
(14, 9),
(15, 2),
(16, 1),
(17, 7),
(18, 11),
(19, 4),
(19, 8),
(20, 10),
(20, 5),
(21, 12),
(22, 11),
(23, 2),
(24, 7),
(25, 8),
(26, 3),
(27, 5),
(27, 10),
(28, 9),
(29, 4),
(29, 12),
(30, 1),
(31, 6),
(32, 10),
(33, 9),
(34, 2),
(35, 12),
(35, 1),
(36, 7),
(36, 11),
(37, 3),
(38, 10),
(38, 2),
(39, 4),
(40, 8),
(40, 6),
(41, 7),
(42, 10),
(43, 2),
(43, 1),
(44, 8),
(45, 9),
(46, 3),
(46, 2),
(47, 12),
(47, 9),
(48, 10),
(49, 4),
(49, 11),
(50, 6),
(51, 6),
(51, 1),
(52, 5),
(53, 6),
(54, 2),
(54, 7),
(55, 8),
(56, 11),
(57, 10),
(58, 3),
(59, 10),
(59, 5),
(60, 4),
(60, 9),
(61, 6),
(61, 7),
(62, 12),
(63, 7),
(63, 10),
(64, 5),
(64, 8),
(65, 9),
(65, 1),
(66, 2),
(67, 4),
(68, 6),
(69, 11),
(70, 8),
(70, 2),
(71, 1),
(72, 10),
(73, 7),
(74, 12),
(75, 9),
(75, 2),
(76, 9),
(76, 3),
(77, 6),
(78, 4),
(78, 10),
(79, 11),
(80, 8),
(81, 1),
(82, 10),
(83, 7),
(83, 5),
(84, 5),
(84, 12),
(85, 2),
(85, 6),
(86, 3),
(87, 11),
(87, 9),
(88, 10),
(88, 2),
(89, 4),
(90, 8),
(91, 7),
(92, 10),
(93, 7),
(93, 6),
(94, 11),
(95, 3),
(96, 1),
(96, 12),
(97, 5),
(97, 2),
(98, 4),
(99, 9),
(100, 8),
(101, 5),
(102, 7),
(102, 10),
(103, 11),
(103, 1),
(104, 8),
(104, 9),
(105, 6),
(105, 2),
(106, 3),
(106, 2),
(107, 4),
(108, 12),
(108, 9),
(109, 10),
(109, 5),
(110, 1),
(111, 6),
(111, 7),
(112, 10),
(113, 7),
(113, 5),
(114, 9),
(115, 3),
(116, 12),
(116, 2),
(117, 4),
(117, 7),
(118, 8),
(118, 5),
(119, 9),
(120, 12),
(121, 2),
(122, 10),
(122, 7),
(123, 6),
(124, 8),
(125, 9),
(126, 3),
(126, 11),
(127, 12),
(127, 2),
(128, 4),
(128, 10),
(129, 7),
(129, 11),
(130, 5),
(131, 12),
(132, 10),
(133, 1),
(133, 6),
(134, 11),
(134, 7),
(135, 9),
(135, 2),
(136, 5),
(137, 4),
(137, 12),
(138, 8),
(138, 5),
(139, 3),
(139, 5),
(140, 9),
(140, 6),
(141, 1),
(141, 6),
(142, 10),
(143, 11),
(143, 12),
(144, 8),
(145, 9),
(145, 7),
(146, 2),
(146, 8),
(147, 3),
(148, 4),
(148, 9),
(149, 7),
(150, 10),
(150, 6),
(151, 12),
(151, 1),
(152, 9),
(152, 7),
(153, 10),
(154, 8),
(155, 2),
(156, 1),
(157, 4),
(157, 3),
(158, 11),
(158, 5),
(159, 6),
(159, 5),
(160, 7),
(160, 9),
(161, 9),
(161, 12),
(162, 10),
(163, 2),
(164, 12),
(165, 6),
(166, 3),
(166, 2),
(167, 4),
(167, 8),
(168, 7),
(168, 9),
(169, 11),
(170, 8),
(170, 5),
(171, 1),
(171, 6),
(172, 10),
(172, 7),
(173, 7),
(174, 9),
(174, 2),
(175, 8),
(176, 3),
(177, 4),
(177, 11),
(178, 7),
(178, 5),
(179, 8),
(179, 1),
(180, 11),
(180, 12),
(181, 10),
(182, 6),
(183, 11),
(184, 8),
(184, 1),
(185, 9),
(186, 2),
(186, 6),
(187, 3),
(188, 4),
(188, 10),
(189, 9),
(189, 5),
(190, 2),
(190, 4),
(191, 12),
(191, 6),
(192, 10),
(193, 7),
(194, 8),
(194, 11),
(195, 1),
(196, 9),
(196, 7),
(197, 10),
(197, 2),
(198, 4),
(198, 3),
(199, 6),
(200, 11),
(200, 1),
(201, 1),
(201, 6),
(202, 10),
(203, 7),
(203, 9),
(204, 8),
(204, 12),
(205, 2),
(205, 6),
(206, 5),
(206, 7),
(207, 3),
(208, 4),
(208, 10),
(209, 11),
(210, 12);

COMMIT;
