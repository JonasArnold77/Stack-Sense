import 'package:flutter/material.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/theme/app_text_styles.dart';

// ---------------------------------------------------------------------------
// Datenmodell für eine Insight-Card
// ---------------------------------------------------------------------------

class InsightCardData {
  final String tag;
  final String title;
  final String text;
  final IconData icon;
  final List<Color> gradient;

  const InsightCardData({
    required this.tag,
    required this.title,
    required this.text,
    required this.icon,
    required this.gradient,
  });
}

// ---------------------------------------------------------------------------
// Einzelne Insight-Card
// ---------------------------------------------------------------------------

class InsightCard extends StatelessWidget {
  final InsightCardData data;
  final double width;

  const InsightCard({super.key, required this.data, required this.width});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: data.gradient,
        ),
        borderRadius: BorderRadius.circular(AppConstants.radiusL),
        boxShadow: [
          BoxShadow(
            color: data.gradient.first.withOpacity(0.30),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppConstants.radiusL),
        child: Stack(
          children: [
            Positioned(
              top: -24,
              right: -24,
              child: Container(
                width: 100,
                height: 100,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withOpacity(0.07),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppConstants.spaceM),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(data.icon, color: Colors.white.withOpacity(0.9), size: 18),
                      const SizedBox(width: 6),
                      Text(
                        data.tag,
                        style: AppTextStyles.caption.copyWith(
                          color: Colors.white.withOpacity(0.85),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    data.title,
                    style: AppTextStyles.labelMedium.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                      height: 1.3,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 6),
                  Text(
                    data.text,
                    style: AppTextStyles.bodySmall.copyWith(
                      color: Colors.white.withOpacity(0.82),
                      height: 1.4,
                    ),
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Horizontale Scroll-Liste (rotiert täglich)
// ---------------------------------------------------------------------------

class DailyInsightsPanel extends StatelessWidget {
  const DailyInsightsPanel({super.key});

  // Gesundheitsbezogene Aussagen hier NUR im Wortlaut der EU-Liste (VO (EU) Nr. 432/2012),
  // siehe backend/data/eu_health_claims.json. Für Stoffe ohne zugelassene Angabe sachlich beschreiben.
  static const _supplements = <InsightCardData>[
    InsightCardData(tag: 'Supplement', title: 'Magnesium Bisglycinat', text: 'An Glycin gebundenes Magnesium. Magnesium trägt zu einer normalen Muskelfunktion und zu einer normalen Funktion des Nervensystems bei.', icon: Icons.nights_stay_outlined, gradient: [Color(0xFF5E35B1), Color(0xFF3949AB)]),
    InsightCardData(tag: 'Supplement', title: 'Vitamin D3 + K2', text: 'Zwei fettlösliche Vitamine. Vitamin D trägt zur Erhaltung normaler Knochen bei, Vitamin K trägt zu einer normalen Blutgerinnung bei.', icon: Icons.wb_sunny_outlined, gradient: [Color(0xFFE65100), Color(0xFFF57C00)]),
    InsightCardData(tag: 'Supplement', title: 'Omega-3 EPA/DHA', text: 'Fettsäuren vor allem aus fettem Fisch und Algen. EPA und DHA tragen zu einer normalen Herzfunktion bei.', icon: Icons.water_drop_outlined, gradient: [Color(0xFF0277BD), Color(0xFF0288D1)]),
    InsightCardData(tag: 'Supplement', title: 'Ashwagandha KSM-66', text: 'Wurzelextrakt aus der ayurvedischen Tradition. Für Ashwagandha ist in der EU keine gesundheitsbezogene Angabe zugelassen.', icon: Icons.spa_outlined, gradient: [Color(0xFF2E7D32), Color(0xFF388E3C)]),
    InsightCardData(tag: 'Supplement', title: 'Zink Bisglycinat', text: 'An Glycin gebundenes Zink. Zink trägt zu einer normalen Funktion des Immunsystems bei.', icon: Icons.shield_outlined, gradient: [Color(0xFF00695C), Color(0xFF00897B)]),
    InsightCardData(tag: 'Supplement', title: 'L-Theanin', text: 'Aminosäure, die natürlich in grünem Tee vorkommt. Für L-Theanin ist in der EU keine gesundheitsbezogene Angabe zugelassen.', icon: Icons.psychology_outlined, gradient: [Color(0xFF558B2F), Color(0xFF689F38)]),
    InsightCardData(tag: 'Supplement', title: 'Kreatin Monohydrat', text: 'Einer der am meisten untersuchten Stoffe im Sport. Kreatin erhöht die körperliche Leistung bei Schnellkrafttraining im Rahmen kurzzeitiger intensiver körperlicher Betätigung.', icon: Icons.fitness_center_outlined, gradient: [Color(0xFF6A1B9A), Color(0xFF7B1FA2)]),
    InsightCardData(tag: 'Supplement', title: 'Coenzym Q10', text: 'Vitaminähnlicher Stoff, den der Körper selbst bildet. Für Coenzym Q10 ist in der EU keine gesundheitsbezogene Angabe zugelassen.', icon: Icons.bolt_outlined, gradient: [Color(0xFFC62828), Color(0xFFD32F2F)]),
    InsightCardData(tag: 'Supplement', title: 'B12 Methylcobalamin', text: 'Eine Form von Vitamin B12. Vitamin B12 trägt zu einer normalen Funktion des Nervensystems und zu einem normalen Energiestoffwechsel bei.', icon: Icons.electric_bolt_outlined, gradient: [Color(0xFF1565C0), Color(0xFF1976D2)]),
    InsightCardData(tag: 'Supplement', title: 'Folsäure (Methylfolat)', text: 'Eine Form von Folat. Folat trägt zum Wachstum des mütterlichen Gewebes während der Schwangerschaft bei.', icon: Icons.favorite_outline, gradient: [Color(0xFFAD1457), Color(0xFFC2185B)]),
  ];

  static const _trends = <InsightCardData>[
    InsightCardData(tag: 'Trend', title: 'Longevity-Stack 2025', text: 'NMN, Resveratrol und Spermidin sind viel diskutiert. Für keinen dieser Stoffe ist in der EU eine gesundheitsbezogene Angabe zugelassen.', icon: Icons.trending_up_outlined, gradient: [Color(0xFF00838F), Color(0xFF00ACC1)]),
    InsightCardData(tag: 'Trend', title: 'Adaptogene im Fokus', text: "Rhodiola, Ashwagandha und Lion's Mane werden immer beliebter. Zugelassene gesundheitsbezogene Angaben gibt es für sie in der EU nicht.", icon: Icons.eco_outlined, gradient: [Color(0xFF37474F), Color(0xFF455A64)]),
    InsightCardData(tag: 'Trend', title: 'Zirkadianer Rhythmus', text: 'Einnahmezeit lohnt sich zu planen — manche Stoffe nimmt man besser mit einer Mahlzeit, andere eher abends.', icon: Icons.schedule_outlined, gradient: [Color(0xFF4527A0), Color(0xFF512DA8)]),
    InsightCardData(tag: 'Trend', title: 'Mikrobiom & Probiotika', text: 'Probiotika sind Produkte mit lebenden Bakterienkulturen. Für Probiotika ist in der EU keine gesundheitsbezogene Angabe zugelassen.', icon: Icons.biotech_outlined, gradient: [Color(0xFF1B5E20), Color(0xFF2E7D32)]),
    InsightCardData(tag: 'Trend', title: 'Magnesium-Renaissance', text: 'Magnesium gibt es in vielen Verbindungen, etwa als Citrat, Bisglycinat oder L-Threonat. Magnesium trägt zur Verringerung von Müdigkeit und Ermüdung bei.', icon: Icons.auto_awesome_outlined, gradient: [Color(0xFF0D47A1), Color(0xFF1565C0)]),
    InsightCardData(tag: 'Trend', title: 'Personalisierung durch KI', text: 'Apps wie VitaShift kombinieren dein Profil, deine Ziele und aktuelle Studiendaten zu einer individuellen Auswahl.', icon: Icons.smart_toy_outlined, gradient: [Color(0xFF880E4F), Color(0xFFAD1457)]),
    InsightCardData(tag: 'Trend', title: 'Schlaf-Optimierung', text: 'Melatonin trägt dazu bei, die Einschlafzeit zu verkürzen. Die positive Wirkung stellt sich bei Einnahme von 1 mg kurz vor dem Schlafengehen ein.', icon: Icons.bedtime_outlined, gradient: [Color(0xFF1A237E), Color(0xFF283593)]),
  ];

  static const _superfoods = <InsightCardData>[
    InsightCardData(tag: 'Lebensmittel', title: 'Sardinen', text: 'Liefern Omega-3-Fettsäuren, Vitamin D, Vitamin B12 und Calcium — eines der nährstoffdichtesten Lebensmittel.', icon: Icons.set_meal_outlined, gradient: [Color(0xFF006064), Color(0xFF00838F)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Leber (Rind)', text: 'Enthält besonders viel Vitamin B12, Eisen, Kupfer, Vitamin A und Folat — wegen des hohen Vitamin-A-Gehalts nur in kleinen Mengen.', icon: Icons.restaurant_outlined, gradient: [Color(0xFF8D1B1B), Color(0xFFB71C1C)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Eier (Vollei)', text: 'Liefern Cholin, Lutein, Vitamin B12 und hochwertiges Protein.', icon: Icons.egg_outlined, gradient: [Color(0xFFF57F17), Color(0xFFF9A825)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Blaubeeren', text: 'Enthalten Anthocyane, die für ihre dunkle Farbe sorgen, sowie Vitamin C und Ballaststoffe.', icon: Icons.grass_outlined, gradient: [Color(0xFF4527A0), Color(0xFF6A1B9A)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Brokkoli', text: 'Enthält Vitamin C, Folat und Sulforaphan — besonders viel davon steckt in rohen Sprossen.', icon: Icons.eco_outlined, gradient: [Color(0xFF2E7D32), Color(0xFF43A047)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Walnüsse', text: 'Eine der wenigen Nüsse mit nennenswerten Mengen an Alpha-Linolensäure (ALA), dazu Vitamin E.', icon: Icons.spa_outlined, gradient: [Color(0xFF4E342E), Color(0xFF6D4C41)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Fermentierte Lebensmittel', text: 'Joghurt, Kefir, Kimchi und Sauerkraut liefern lebende Kulturen für ein diverses Mikrobiom.', icon: Icons.science_outlined, gradient: [Color(0xFF00695C), Color(0xFF00897B)]),
    InsightCardData(tag: 'Lebensmittel', title: 'Kurkuma + schwarzer Pfeffer', text: 'Curcumin, der Farbstoff im Kurkuma, wird schlecht aufgenommen — Piperin aus schwarzem Pfeffer erhöht die Aufnahme.', icon: Icons.local_fire_department_outlined, gradient: [Color(0xFFE65100), Color(0xFFF57C00)]),
  ];

  int _dayIndex() {
    final now = DateTime.now();
    return now.difference(DateTime(now.year)).inDays;
  }

  @override
  Widget build(BuildContext context) {
    final idx = _dayIndex();
    final cards = [
      _supplements[idx % _supplements.length],
      _trends[idx % _trends.length],
      _superfoods[idx % _superfoods.length],
    ];

    final cardWidth = MediaQuery.of(context).size.width * 0.78;

    return SizedBox(
      height: 178,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.only(
          left: AppConstants.screenPaddingH,
          right: AppConstants.screenPaddingH,
          top: AppConstants.spaceM,
          bottom: AppConstants.spaceM,
        ),
        itemCount: cards.length,
        itemBuilder: (context, i) => Padding(
          padding:
              EdgeInsets.only(right: i < cards.length - 1 ? AppConstants.spaceM : 0),
          child: InsightCard(data: cards[i], width: cardWidth),
        ),
      ),
    );
  }
}
