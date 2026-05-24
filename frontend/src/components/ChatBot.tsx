import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, Wrench } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import type { Language } from '../i18n/translations';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Multilingual ChatBot translations
const CHATBOT_TRANSLATIONS: Record<Language, {
  title: string;
  online: string;
  clear: string;
  placeholder: string;
  welcome: string;
  cleared: string;
  suggestions: string[];
  responses: Record<string, string>;
  navigation: Record<string, { path: string; steps: string[] }>;
}> = {
  en: {
    title: 'SmartMaint AI',
    online: 'Online',
    clear: 'Clear',
    placeholder: 'Ask about maintenance, alerts, reports...',
    welcome: `👋 **Welcome to SmartMaint AI!**

I can help you with:
🔧 **Machine Status** → Health scores, Critical/Warning alerts
📊 **Reports & Data** → Generate reports, view sensor data
🧭 **Navigation** → "Where is..." or "How to find..."
❓ **Questions** → Ask anything about maintenance!

**Quick examples:**
• "Where are my devices?"
• "How to generate a report?"
• "What does critical status mean?"
• "How to change language?"

What can I help you with today?`,
    cleared: `🗑️ Chat cleared!

How can I help you today?

Try asking:
• "Where are devices?"
• "How to download PDF?"
• "What is health score?"
• "Navigation help"`,
    suggestions: ['Health score?', 'Critical status?', 'Warning status?', 'RUL meaning?', 'Where are devices?', 'How to search?', 'Navigation help'],
    responses: {
      'health score': 'Health Score is calculated based on sensor data analysis. A score above 85% is excellent, 70-85% needs attention, and below 70% requires immediate maintenance.',
      'critical': 'Critical status means the machine health is below 70%. Immediate intervention is required to prevent failure. Check the alerts page for detailed diagnostics.',
      'warning': 'Warning status indicates health between 70-85%. Schedule maintenance soon to prevent degradation.',
      'rul': 'RUL (Remaining Useful Life) is our AI prediction of how many cycles/hours the machine has before potential failure.',
      'report': 'You can generate maintenance reports from the Reports page. Reports include diagnostics, recommendations, and health trends.',
      'sensor': 'Sensor data includes vibration, temperature, pressure, and operational metrics. View detailed sensor data in the device details page.',
      'maintenance': 'Maintenance recommendations are AI-generated based on current health status and historical data. Check the device details page for specific recommendations.',
      'alert': 'Alerts are generated when health scores drop or anomalies are detected. View all alerts in the Alerts page.',
      'pdf': 'You can download PDF reports from the device details page. Each report includes full diagnostics and recommendations.',
      'vibration': 'Vibration sensors detect mechanical issues like bearing wear, misalignment, or imbalance. High vibration levels indicate potential mechanical failure.',
      'temperature': 'Temperature monitoring detects overheating, which can indicate lubrication issues, electrical problems, or excessive load.',
      'where': 'To find anything in the app:\n\n1. **Devices** → Click "Devices" in sidebar to see all machines\n2. **Reports** → Click "Reports" for maintenance reports\n3. **Alerts** → Click "Alerts" for warnings and notifications\n4. **Settings** → Click "Settings" (gear icon) to change preferences\n5. **Admin Panel** → Click "Dashboard" (Admin only) to manage users',
      'how to': 'Need help navigating? Here\'s how to find things:\n\n📱 **See all machines** → Click "Devices" in the sidebar\n📊 **View health data** → Click on any device name\n🚨 **Check alerts** → Click "Alerts" in sidebar\n📄 **Generate reports** → Go to "Reports" or device details\n⚙️ **Change settings** → Click gear icon in top right\n👥 **Manage users** → Admin: click "Dashboard"',
      'find': 'To locate features in SmartMaint:\n\n🔍 **Search devices** → Use search box in "Devices" page\n📈 **View charts** → Click any device → "View Sensor Data"\n📋 **Download PDF** → Device details → "Download PDF" button\n🔔 **See notifications** → Click bell icon in header\n🌐 **Change language** → Click globe icon in header',
    },
    navigation: {
      'devices': { path: '/devices', steps: ['Click "Devices" in left sidebar', 'View list of all machines', 'Click any device for details'] },
      'reports': { path: '/reports', steps: ['Click "Reports" in sidebar', 'Select a machine', 'Click "Generate Report"'] },
      'alerts': { path: '/alerts', steps: ['Click "Alerts" in sidebar', 'View all notifications', 'Filter by severity'] },
      'settings': { path: '/settings', steps: ['Click gear icon in top right', 'Change theme or language', 'Save preferences'] },
      'sensor data': { path: '/device/:id/sensors', steps: ['Go to "Devices"', 'Click on a machine', 'Click "View Sensor Data" button'] },
      'prediction': { path: '/device/:id/prediction', steps: ['Open device details', 'Click "Request Prediction"', 'View AI analysis'] },
      'pdf': { path: '/device/:id', steps: ['Open any device', 'Look for "Download PDF" button', 'Click to download report'] },
      'users': { path: '/dashboard', steps: ['Admin only: Click "Dashboard"', 'Select "Users" tab', 'Add/edit/remove users'] },
      'admin': { path: '/dashboard', steps: ['Admin: Click "Dashboard" in sidebar', 'View statistics', 'Manage users and settings'] },
      'logout': { path: '/', steps: ['Click your email in top right', 'Click "Logout"', 'Confirm to sign out'] },
      'language': { path: '/', steps: ['Click globe icon in header', 'Select your language', 'Changes apply immediately'] },
      'theme': { path: '/', steps: ['Click sun/moon icon in header', 'Toggle between dark/light', 'Theme saves automatically'] },
      'search': { path: '/devices', steps: ['Go to "Devices" page', 'Type in search box', 'Results filter automatically'] },
      'qr': { path: '/qphone', steps: ['Admin: Click "QPhone" in sidebar', 'Generate QR code', 'Scan with mobile device'] },
      'mobile': { path: '/qphone', steps: ['Go to "QPhone" page', 'Start ngrok tunnel', 'Scan QR with phone'] },
      'delete': { path: '/devices', steps: ['Go to "Devices"', 'Find the machine', 'Click trash icon to delete'] },
      'upload': { path: '/upload', steps: ['Click "Upload Data" in sidebar', 'Select CSV file', 'Wait for processing'] },
    }
  },
  ar: {
    title: 'مساعد سمارت مينت',
    online: 'متصل',
    clear: 'مسح',
    placeholder: 'اسأل عن الصيانة، التنبيهات، التقارير...',
    welcome: `👋 **مرحباً بك في مساعد سمارت مينت!**

يمكنني مساعدتك في:
🔧 **حالة المعدات** → نتائج الصحة، تنبيهات الخطورة
📊 **التقارير والبيانات** → إنشاء تقارير، عرض بيانات الحساسات
🧭 **التنقل** → "أين..." أو "كيف أجد..."
❓ **الأسئلة** → اسأل أي شيء عن الصيانة!

**أمثلة سريعة:**
• "أين أجهزتي؟"
• "كيف أنشئ تقرير؟"
• "ماذا يعني حالة خطيرة؟"
• "كيف أغير اللغة؟"

بماذا يمكنني مساعدتك اليوم؟`,
    cleared: `🗑️ تم مسح المحادثة!

كيف يمكنني مساعدتك اليوم؟

جرب أن تسأل:
• "أين الأجهزة؟"
• "كيف أحمل PDF؟"
• "ما هو مؤشر الصحة؟"
• "مساعدة التنقل"`,
    suggestions: ['مؤشر الصحة؟', 'حالة خطيرة؟', 'حالة تحذير؟', 'متى العطل؟', 'أين الأجهزة؟', 'كيف أبحث؟', 'مساعدة التنقل'],
    responses: {
      'health score': 'مؤشر الصحة يُحسب بناءً على تحليل بيانات الحساسات. النتيجة فوق 85% ممتازة، 70-85% تحتاج اهتمام، وأقل من 70% تتطلب صيانة فورية.',
      'critical': 'الحالة الخطيرة تعني أن صحة الماكينة أقل من 70%. التدخل الفوري مطلوب لمنع العطل. تحقق من صفحة التنبيهات للتشخيص التفصيلي.',
      'warning': 'حالة التحذير تشير إلى صحة بين 70-85%. الجهاز يعمل لكن يظهر علامات تدهور. جدول صيانة قريباً لمنع المزيد.',
      'rul': 'العمر المتبقي (RUL) هو توقع الذكاء الاصطناعي لعدد الدورات/الساعات المتبقية قبل العطل المحتمل.',
      'report': 'يمكنك إنشاء تقارير الصيانة من صفحة التقارير. تشمل التقارير التشخيصات والتوصيات واتجاهات الصحة.',
      'sensor': 'بيانات الحساسات تشمل الاهتزاز، الحرارة، الضغط، ومؤشرات التشغيل. شاهد البيانات التفصيلية في صفحة تفاصيل الجهاز.',
      'maintenance': 'توصيات الصيانة يولدها الذكاء الاصطناعي بناءً على حالة الصحة الحالية والبيانات التاريخية. تحقق من صفحة تفاصيل الجهاز للتوصيات المحددة.',
      'alert': 'التنبيهات تُنشأ عندما تنخفض نتائج الصحة أو يُكتشف شذوذ. شاهد جميع التنبيهات في صفحة التنبيهات.',
      'pdf': 'يمكنك تحميل تقارير PDF من صفحة تفاصيل الجهاز. كل تقرير يشمل التشخيص الكامل والتوصيات.',
      'vibration': 'حساسات الاهتزاز تكتشف مشاكل ميكانيكية مثل تآكل المحامل، عدم المحاذاة، أو الاختلال. مستويات الاهتزاز العالية تشير إلى عطل ميكانيكي محتمل.',
      'temperature': 'مراقبة الحرارة تكتشف ارتفاع الحرارة، مما قد يشير إلى مشاكل التزييت، مشاكل كهربائية، أو حمل زائد.',
      'where': 'للعثور على أي شيء في التطبيق:\n\n1. **الأجهزة** → اضغط "Devices" في الشريط الجانبي\n2. **التقارير** → اضغط "Reports" لتقارير الصيانة\n3. **التنبيهات** → اضغط "Alerts" للتحذيرات\n4. **الإعدادات** → اضغط أيقونة التروس لتغيير التفضيلات\n5. **لوحة الإدارة** → اضغط "Dashboard" (للأدمن فقط)',
      'how to': 'تحتاج مساعدة في التنقل؟ إليك كيفية العثور على الأشياء:\n\n📱 **رؤية جميع الأجهزة** → اضغط "Devices" في الشريط الجانبي\n📊 **عرض بيانات الصحة** → اضغط على اسم أي جهاز\n🚨 **التحقق من التنبيهات** → اضغط "Alerts" في الشريط الجانبي\n📄 **إنشاء تقارير** → اذهب إلى "Reports" أو تفاصيل الجهاز\n⚙️ **تغيير الإعدادات** → اضغط أيقونة التروس في الأعلى\n👥 **إدارة المستخدمين** → الأدمن: اضغط "Dashboard"',
      'find': 'لتحديد موقع الميزات في سمارت مينت:\n\n🔍 **البحث عن الأجهزة** → استخدم مربع البحث في صفحة "Devices"\n📈 **عرض الرسوم البيانية** → اضغط أي جهاز → "View Sensor Data"\n📋 **تحميل PDF** → تفاصيل الجهاز → زر "Download PDF"\n🔔 **رؤية الإشعارات** → اضغط أيقونة الجرس في الأعلى\n🌐 **تغيير اللغة** → اضغط أيقونة الكرة الأرضية في الأعلى',
    },
    navigation: {
      'devices': { path: '/devices', steps: ['اضغط "Devices" في الشريط الجانبي الأيسر', 'عرض قائمة جميع الماكينات', 'اضغط أي جهاز للتفاصيل'] },
      'reports': { path: '/reports', steps: ['اضغط "Reports" في الشريط الجانبي', 'اختر ماكينة', 'اضغط "Generate Report"'] },
      'alerts': { path: '/alerts', steps: ['اضغط "Alerts" في الشريط الجانبي', 'عرض جميع الإشعارات', 'صنف حسب الخطورة'] },
      'settings': { path: '/settings', steps: ['اضغط أيقونة التروس في الأعلى', 'غير الثيم أو اللغة', 'احفظ التفضيلات'] },
      'sensor data': { path: '/device/:id/sensors', steps: ['اذهب إلى "Devices"', 'اضغط على ماكينة', 'اضغط زر "View Sensor Data"'] },
      'prediction': { path: '/device/:id/prediction', steps: ['افتح تفاصيل الجهاز', 'اضغط "Request Prediction"', 'شاهد تحليل الذكاء الاصطناعي'] },
      'pdf': { path: '/device/:id', steps: ['افتح أي جهاز', 'ابحث عن زر "Download PDF"', 'اضغط لتحميل التقرير'] },
      'users': { path: '/dashboard', steps: ['الأدمن فقط: اضغط "Dashboard"', 'اختر تبويب "Users"', 'أضف/عدل/احذف مستخدمين'] },
      'admin': { path: '/dashboard', steps: ['الأدمن: اضغط "Dashboard" في الشريط', 'عرض الإحصائيات', 'إدارة المستخدمين والإعدادات'] },
      'logout': { path: '/', steps: ['اضغط بريدك في الأعلى', 'اضغط "Logout"', 'أكد لتسجيل الخروج'] },
      'language': { path: '/', steps: ['اضغط أيقونة الكرة الأرضية في الأعلى', 'اختر لغتك', 'التغييرات تُطبق فوراً'] },
      'theme': { path: '/', steps: ['اضغط أيقونة الشمس/القمر في الأعلى', 'بدّل بين الوضع الداكن/الفاتح', 'الثيم يُحفظ تلقائياً'] },
      'search': { path: '/devices', steps: ['اذهب إلى صفحة "Devices"', 'اكتب في مربع البحث', 'النتائج تُصفى تلقائياً'] },
      'qr': { path: '/qphone', steps: ['الأدمن: اضغط "QPhone" في الشريط', 'أنشئ رمز QR', 'امسح بهاتفك المحمول'] },
      'mobile': { path: '/qphone', steps: ['اذهب إلى صفحة "QPhone"', 'شغل ngrok tunnel', 'امسح QR بالهاتف'] },
      'delete': { path: '/devices', steps: ['اذهب إلى "Devices"', 'اعثر على الماكينة', 'اضغط أيقونة السلة للحذف'] },
      'upload': { path: '/upload', steps: ['اضغط "Upload Data" في الشريط', 'اختر ملف CSV', 'انتظر المعالجة'] },
    }
  },
  fr: {
    title: 'Assistant SmartMaint',
    online: 'En ligne',
    clear: 'Effacer',
    placeholder: 'Posez une question sur la maintenance, alertes, rapports...',
    welcome: `👋 **Bienvenue dans l'Assistant SmartMaint!**

Je peux vous aider avec:
🔧 **État des Machines** → Scores de santé, Alertes Critiques
📊 **Rapports & Données** → Générer rapports, voir capteurs
🧭 **Navigation** → "Où est..." ou "Comment trouver..."
❓ **Questions** → Posez toutes vos questions!

**Exemples rapides:**
• "Où sont mes appareils?"
• "Comment générer un rapport?"
• "Que signifie statut critique?"
• "Comment changer la langue?"

Comment puis-je vous aider aujourd'hui?`,
    cleared: `🗑️ Chat effacé!

Comment puis-je vous aider aujourd'hui?

Essayez de demander:
• "Où sont les appareils?"
• "Comment télécharger PDF?"
• "Qu'est-ce que score de santé?"
• "Aide navigation"`,
    suggestions: ['Score santé?', 'Statut critique?', 'Statut avertissement?', 'RUL?', 'Où appareils?', 'Comment chercher?', 'Aide navigation'],
    responses: {
      'health score': 'Le Score de Santé est calculé basé sur l\'analyse des données des capteurs. Un score au-dessus de 85% est excellent, 70-85% nécessite attention, et en-dessous de 70% requiert maintenance immédiate.',
      'critical': 'Le statut Critique signifie que la santé de la machine est sous 70%. Intervention immédiate requise pour prévenir la panne. Vérifiez la page Alertes pour le diagnostic détaillé.',
      'warning': 'Le statut Avertissement indique une santé entre 70-85%. La machine fonctionne encore mais montre des signes de dégradation. Planifiez maintenance bientôt.',
      'rul': 'RUL (Vie Utile Restante) est notre prédiction IA de combien de cycles/heures la machine a avant panne potentielle.',
      'report': 'Vous pouvez générer des rapports de maintenance depuis la page Rapports. Les rapports incluent diagnostics, recommandations, et tendances de santé.',
      'sensor': 'Les données des capteurs incluent vibration, température, pression, et métriques opérationnelles. Voir les données détaillées dans la page détails de l\'appareil.',
      'maintenance': 'Les recommandations de maintenance sont générées par IA basées sur l\'état de santé actuel et données historiques. Vérifiez la page détails pour recommandations spécifiques.',
      'alert': 'Les alertes sont générées quand les scores de santé baissent ou des anomalies sont détectées. Voir toutes les alertes dans la page Alertes.',
      'pdf': 'Vous pouvez télécharger des rapports PDF depuis la page détails de l\'appareil. Chaque rapport inclut diagnostic complet et recommandations.',
      'vibration': 'Les capteurs de vibration détectent problèmes mécaniques comme usure roulements, désalignement, ou déséquilibre. Hauts niveaux de vibration indiquent panne mécanique potentielle.',
      'temperature': 'La surveillance de température détecte surchauffe, ce qui peut indiquer problèmes de lubrification, problèmes électriques, ou charge excessive.',
      'where': 'Pour trouver quoi que ce soit dans l\'app:\n\n1. **Appareils** → Cliquez "Devices" dans la barre latérale\n2. **Rapports** → Cliquez "Reports" pour rapports maintenance\n3. **Alertes** → Cliquez "Alerts" pour avertissements\n4. **Paramètres** → Cliquez icône engrenage pour préférences\n5. **Panneau Admin** → Cliquez "Dashboard" (Admin seulement)',
      'how to': 'Besoin d\'aide pour naviguer? Voici comment trouver les choses:\n\n📱 **Voir tous appareils** → Cliquez "Devices" dans la barre latérale\n📊 **Voir données santé** → Cliquez sur nom d\'appareil\n🚨 **Vérifier alertes** → Cliquez "Alerts" dans la barre\n📄 **Générer rapports** → Allez à "Reports" ou détails appareil\n⚙️ **Changer paramètres** → Cliquez icône engrenage en haut\n👥 **Gérer utilisateurs** → Admin: cliquez "Dashboard"',
      'find': 'Pour localiser les fonctionnalités dans SmartMaint:\n\n🔍 **Rechercher appareils** → Utilisez boîte recherche dans page "Devices"\n📈 **Voir graphiques** → Cliquez appareil → "View Sensor Data"\n📋 **Télécharger PDF** → Détails appareil → bouton "Download PDF"\n🔔 **Voir notifications** → Cliquez icône cloche en haut\n🌐 **Changer langue** → Cliquez icône globe en haut',
    },
    navigation: {
      'devices': { path: '/devices', steps: ['Cliquez "Devices" dans la barre latérale gauche', 'Voir liste de toutes les machines', 'Cliquez appareil pour détails'] },
      'reports': { path: '/reports', steps: ['Cliquez "Reports" dans la barre', 'Sélectionnez une machine', 'Cliquez "Generate Report"'] },
      'alerts': { path: '/alerts', steps: ['Cliquez "Alerts" dans la barre', 'Voir toutes notifications', 'Filtrez par gravité'] },
      'settings': { path: '/settings', steps: ['Cliquez icône engrenage en haut', 'Changez thème ou langue', 'Enregistrez préférences'] },
      'sensor data': { path: '/device/:id/sensors', steps: ['Allez à "Devices"', 'Cliquez sur une machine', 'Cliquez bouton "View Sensor Data"'] },
      'prediction': { path: '/device/:id/prediction', steps: ['Ouvrez détails appareil', 'Cliquez "Request Prediction"', 'Voir analyse IA'] },
      'pdf': { path: '/device/:id', steps: ['Ouvrez appareil', 'Cherchez bouton "Download PDF"', 'Cliquez pour télécharger'] },
      'users': { path: '/dashboard', steps: ['Admin seulement: Cliquez "Dashboard"', 'Sélectionnez onglet "Users"', 'Ajoutez/modifiez/supprimez utilisateurs'] },
      'admin': { path: '/dashboard', steps: ['Admin: Cliquez "Dashboard" dans barre', 'Voir statistiques', 'Gérer utilisateurs et paramètres'] },
      'logout': { path: '/', steps: ['Cliquez votre email en haut', 'Cliquez "Logout"', 'Confirmez déconnexion'] },
      'language': { path: '/', steps: ['Cliquez icône globe en haut', 'Sélectionnez votre langue', 'Changements appliqués immédiatement'] },
      'theme': { path: '/', steps: ['Cliquez icône soleil/lune en haut', 'Basculez sombre/clair', 'Thème sauvegardé automatiquement'] },
      'search': { path: '/devices', steps: ['Allez à page "Devices"', 'Tapez dans boîte recherche', 'Résultats filtrés automatiquement'] },
      'qr': { path: '/qphone', steps: ['Admin: Cliquez "QPhone" dans barre', 'Générez code QR', 'Scannez avec téléphone'] },
      'mobile': { path: '/qphone', steps: ['Allez à page "QPhone"', 'Démarrez ngrok tunnel', 'Scannez QR avec téléphone'] },
      'delete': { path: '/devices', steps: ['Allez à "Devices"', 'Trouvez la machine', 'Cliquez icône poubelle pour supprimer'] },
      'upload': { path: '/upload', steps: ['Cliquez "Upload Data" dans barre', 'Sélectionnez fichier CSV', 'Attendez traitement'] },
    }
  },
  es: {
    title: 'Asistente SmartMaint',
    online: 'En línea',
    clear: 'Limpiar',
    placeholder: 'Pregunta sobre mantenimiento, alertas, informes...',
    welcome: `👋 **¡Bienvenido al Asistente SmartMaint!**

Puedo ayudarte con:
🔧 **Estado de Máquinas** → Puntuaciones de salud, Alertas Críticas
📊 **Informes & Datos** → Generar informes, ver datos de sensores
🧭 **Navegación** → "Dónde está..." o "Cómo encontrar..."
❓ **Preguntas** → ¡Pregunta cualquier cosa!

**Ejemplos rápidos:**
• "¿Dónde están mis dispositivos?"
• "¿Cómo generar un informe?"
• "¿Qué significa estado crítico?"
• "¿Cómo cambiar el idioma?"

¿Cómo puedo ayudarte hoy?`,
    cleared: `🗑️ ¡Chat limpiado!

¿Cómo puedo ayudarte hoy?

Intenta preguntar:
• "¿Dónde están los dispositivos?"
• "¿Cómo descargar PDF?"
• "¿Qué es puntuación de salud?"
• "Ayuda de navegación"`,
    suggestions: ['¿Puntuación salud?', '¿Estado crítico?', '¿Estado advertencia?', '¿RUL?', '¿Dónde dispositivos?', '¿Cómo buscar?', 'Ayuda navegación'],
    responses: {
      'health score': 'La Puntuación de Salud se calcula basada en análisis de datos de sensores. Una puntuación sobre 85% es excelente, 70-85% necesita atención, y debajo de 70% requiere mantenimiento inmediato.',
      'critical': 'El estado Crítico significa que la salud de la máquina está debajo de 70%. Se requiere intervención inmediata para prevenir fallo. Verifique página Alertas para diagnóstico detallado.',
      'warning': 'El estado Advertencia indica salud entre 70-85%. La máquina aún funciona pero muestra signos de degradación. Programe mantenimiento pronto.',
      'rul': 'RUL (Vida Útil Restante) es nuestra predicción IA de cuántos ciclos/horas tiene la máquina antes de fallo potencial.',
      'report': 'Puede generar informes de mantenimiento desde la página Informes. Los informes incluyen diagnósticos, recomendaciones, y tendencias de salud.',
      'sensor': 'Los datos de sensores incluyen vibración, temperatura, presión, y métricas operacionales. Ver datos detallados en página detalles del dispositivo.',
      'maintenance': 'Las recomendaciones de mantenimiento son generadas por IA basadas en estado de salud actual y datos históricos. Verifique página detalles para recomendaciones específicas.',
      'alert': 'Las alertas se generan cuando las puntuaciones de salud bajan o anomalías son detectadas. Ver todas las alertas en página Alertas.',
      'pdf': 'Puede descargar informes PDF desde la página detalles del dispositivo. Cada informe incluye diagnóstico completo y recomendaciones.',
      'vibration': 'Los sensores de vibración detectan problemas mecánicos como desgaste de rodamientos, desalineación, o desequilibrio. Altos niveles de vibración indican fallo mecánico potencial.',
      'temperature': 'El monitoreo de temperatura detecta sobrecalentamiento, lo cual puede indicar problemas de lubricación, problemas eléctricos, o carga excesiva.',
      'where': 'Para encontrar cualquier cosa en la app:\n\n1. **Dispositivos** → Haga clic "Devices" en barra lateral\n2. **Informes** → Haga clic "Reports" para informes mantenimiento\n3. **Alertas** → Haga clic "Alerts" para advertencias\n4. **Configuración** → Haga clic icono engranaje para preferencias\n5. **Panel Admin** → Haga clic "Dashboard" (Admin solamente)',
      'how to': '¿Necesita ayuda para navegar? Así es como encontrar cosas:\n\n📱 **Ver todos dispositivos** → Haga clic "Devices" en barra lateral\n📊 **Ver datos salud** → Haga clic en nombre de dispositivo\n🚨 **Verificar alertas** → Haga clic "Alerts" en barra\n📄 **Generar informes** → Vaya a "Reports" o detalles dispositivo\n⚙️ **Cambiar configuración** → Haga clic icono engranaje arriba\n👥 **Gestionar usuarios** → Admin: haga clic "Dashboard"',
      'find': 'Para localizar características en SmartMaint:\n\n🔍 **Buscar dispositivos** → Use caja búsqueda en página "Devices"\n📈 **Ver gráficos** → Haga clic dispositivo → "View Sensor Data"\n📋 **Descargar PDF** → Detalles dispositivo → botón "Download PDF"\n🔔 **Ver notificaciones** → Haga clic icono campana arriba\n🌐 **Cambiar idioma** → Haga clic icono globo arriba',
    },
    navigation: {
      'devices': { path: '/devices', steps: ['Haga clic "Devices" en barra lateral izquierda', 'Ver lista de todas las máquinas', 'Haga clic dispositivo para detalles'] },
      'reports': { path: '/reports', steps: ['Haga clic "Reports" en barra', 'Seleccione una máquina', 'Haga clic "Generate Report"'] },
      'alerts': { path: '/alerts', steps: ['Haga clic "Alerts" en barra', 'Ver todas notificaciones', 'Filtre por gravedad'] },
      'settings': { path: '/settings', steps: ['Haga clic icono engranaje arriba', 'Cambie tema o idioma', 'Guarde preferencias'] },
      'sensor data': { path: '/device/:id/sensors', steps: ['Vaya a "Devices"', 'Haga clic en una máquina', 'Haga clic botón "View Sensor Data"'] },
      'prediction': { path: '/device/:id/prediction', steps: ['Abra detalles dispositivo', 'Haga clic "Request Prediction"', 'Ver análisis IA'] },
      'pdf': { path: '/device/:id', steps: ['Abra dispositivo', 'Busque botón "Download PDF"', 'Haga clic para descargar'] },
      'users': { path: '/dashboard', steps: ['Admin solamente: Haga clic "Dashboard"', 'Seleccione pestaña "Users"', 'Añada/edite/elimine usuarios'] },
      'admin': { path: '/dashboard', steps: ['Admin: Haga clic "Dashboard" en barra', 'Ver estadísticas', 'Gestionar usuarios y configuración'] },
      'logout': { path: '/', steps: ['Haga clic su email arriba', 'Haga clic "Logout"', 'Confirme cierre sesión'] },
      'language': { path: '/', steps: ['Haga clic icono globo arriba', 'Seleccione su idioma', 'Cambios aplicados inmediatamente'] },
      'theme': { path: '/', steps: ['Haga clic icono sol/luna arriba', 'Alterne oscuro/claro', 'Tema guardado automáticamente'] },
      'search': { path: '/devices', steps: ['Vaya a página "Devices"', 'Escriba en caja búsqueda', 'Resultados filtrados automáticamente'] },
      'qr': { path: '/qphone', steps: ['Admin: Haga clic "QPhone" en barra', 'Genere código QR', 'Escanee con teléfono'] },
      'mobile': { path: '/qphone', steps: ['Vaya a página "QPhone"', 'Inicie ngrok tunnel', 'Escanee QR con teléfono'] },
      'delete': { path: '/devices', steps: ['Vaya a "Devices"', 'Encuentre la máquina', 'Haga clic icono basura para eliminar'] },
      'upload': { path: '/upload', steps: ['Haga clic "Upload Data" en barra', 'Seleccione archivo CSV', 'Espere procesamiento'] },
    }
  },
  de: {
    title: 'SmartMaint Assistent',
    online: 'Online',
    clear: 'Löschen',
    placeholder: 'Fragen zu Wartung, Alarme, Berichte...',
    welcome: `👋 **Willkommen beim SmartMaint Assistenten!**

Ich kann Ihnen helfen mit:
🔧 **Maschinenstatus** → Gesundheitswerte, Kritische Alarme
📊 **Berichte & Daten** → Berichte erstellen, Sensordaten ansehen
🧭 **Navigation** → "Wo ist..." oder "Wie finde ich..."
❓ **Fragen** → Fragen Sie alles zur Wartung!

**Schnelle Beispiele:**
• "Wo sind meine Geräte?"
• "Wie erstelle ich einen Bericht?"
• "Was bedeutet kritischer Status?"
• "Wie ändere ich die Sprache?"

Wie kann ich Ihnen heute helfen?`,
    cleared: `🗑️ Chat gelöscht!

Wie kann ich Ihnen heute helfen?

Versuchen Sie zu fragen:
• "Wo sind die Geräte?"
• "Wie lade ich PDF herunter?"
• "Was ist Gesundheitswert?"
• "Navigation Hilfe"`,
    suggestions: ['Gesundheitswert?', 'Kritischer Status?', 'Warnungsstatus?', 'RUL?', 'Wo Geräte?', 'Wie suchen?', 'Navigation Hilfe'],
    responses: {
      'health score': 'Der Gesundheitswert wird basierend auf Sensordatenanalyse berechnet. Ein Wert über 85% ist ausgezeichnet, 70-85% braucht Aufmerksamkeit, und unter 70% erfordert sofortige Wartung.',
      'critical': 'Kritischer Status bedeutet, dass die Maschinengesundheit unter 70% ist. Sofortiges Eingreifen ist erforderlich, um Ausfall zu verhindern. Überprüfen Sie die Alarmseite für detaillierte Diagnose.',
      'warning': 'Warnungsstatus zeigt Gesundheit zwischen 70-85%. Die Maschine läuft noch, zeigt aber Abbausymptome. Planen Sie bald Wartung.',
      'rul': 'RUL (Restliche Nutzungsdauer) ist unsere KI-Vorhersage, wie viele Zyklen/Stunden die Maschine vor potenziellem Ausfall hat.',
      'report': 'Sie können Wartungsberichte von der Berichtsseite erstellen. Berichte umfassen Diagnosen, Empfehlungen, und Gesundheitstrends.',
      'sensor': 'Sensordaten umfassen Vibration, Temperatur, Druck, und Betriebsmetriken. Detaillierte Daten in der Gerätedetailseite ansehen.',
      'maintenance': 'Wartungsempfehlungen werden von KI basierend auf aktuellem Gesundheitsstatus und historischen Daten generiert. Überprüfen Sie Details für spezifische Empfehlungen.',
      'alert': 'Alarme werden erzeugt, wenn Gesundheitswerte fallen oder Anomalien erkannt werden. Alle Alarme in der Alarmseite ansehen.',
      'pdf': 'Sie können PDF-Berichte von der Gerätedetailseite herunterladen. Jeder Bericht umfasst vollständige Diagnose und Empfehlungen.',
      'vibration': 'Vibrationssensoren erkennen mechanische Probleme wie Lagerverschleiß, Fehlausrichtung, oder Unwucht. Hohe Vibration zeigt potenziellen mechanischen Ausfall.',
      'temperature': 'Temperaturüberwachung erkennt Überhitzung, was auf Schmierprobleme, elektrische Probleme, oder Überlastung hinweisen kann.',
      'where': 'Um etwas in der App zu finden:\n\n1. **Geräte** → Klicken Sie "Devices" in der Seitenleiste\n2. **Berichte** → Klicken Sie "Reports" für Wartungsberichte\n3. **Alarme** → Klicken Sie "Alerts" für Warnungen\n4. **Einstellungen** → Klicken Sie Zahnrad-Symbol für Einstellungen\n5. **Admin-Panel** → Klicken Sie "Dashboard" (nur Admin)',
      'how to': 'Brauchen Sie Navigationshilfe? So finden Sie Dinge:\n\n📱 **Alle Geräte sehen** → Klicken Sie "Devices" in der Seitenleiste\n📊 **Gesundheitsdaten ansehen** → Klicken Sie auf Gerätenamen\n🚨 **Alarme prüfen** → Klicken Sie "Alerts" in der Seitenleiste\n📄 **Berichte erstellen** → Gehen Sie zu "Reports" oder Gerätedetails\n⚙️ **Einstellungen ändern** → Klicken Sie Zahnrad-Symbol oben\n👥 **Benutzer verwalten** → Admin: klicken Sie "Dashboard"',
      'find': 'Um Funktionen in SmartMaint zu finden:\n\n🔍 **Geräte suchen** → Verwenden Sie Suchbox in "Devices" Seite\n📈 **Diagramme ansehen** → Klicken Sie Gerät → "View Sensor Data"\n📋 **PDF herunterladen** → Gerätedetails → "Download PDF" Button\n🔔 **Benachrichtigungen sehen** → Klicken Sie Glocken-Symbol oben\n🌐 **Sprache ändern** → Klicken Sie Globus-Symbol oben',
    },
    navigation: {
      'devices': { path: '/devices', steps: ['Klicken Sie "Devices" in linker Seitenleiste', 'Liste aller Maschinen ansehen', 'Gerät für Details klicken'] },
      'reports': { path: '/reports', steps: ['Klicken Sie "Reports" in Seitenleiste', 'Wählen Sie Maschine', 'Klicken Sie "Generate Report"'] },
      'alerts': { path: '/alerts', steps: ['Klicken Sie "Alerts" in Seitenleiste', 'Alle Benachrichtigungen ansehen', 'Nach Schweregrad filtern'] },
      'settings': { path: '/settings', steps: ['Klicken Sie Zahnrad-Symbol oben', 'Thema oder Sprache ändern', 'Einstellungen speichern'] },
      'sensor data': { path: '/device/:id/sensors', steps: ['Gehen Sie zu "Devices"', 'Klicken Sie auf Maschine', 'Klicken Sie "View Sensor Data" Button'] },
      'prediction': { path: '/device/:id/prediction', steps: ['Gerätedetails öffnen', 'Klicken Sie "Request Prediction"', 'KI-Analyse ansehen'] },
      'pdf': { path: '/device/:id', steps: ['Gerät öffnen', 'Suchen Sie "Download PDF" Button', 'Klicken zum Herunterladen'] },
      'users': { path: '/dashboard', steps: ['Nur Admin: Klicken Sie "Dashboard"', 'Wählen Sie "Users" Tab', 'Benutzer hinzufügen/bearbeiten/löschen'] },
      'admin': { path: '/dashboard', steps: ['Admin: Klicken Sie "Dashboard" in Seitenleiste', 'Statistiken ansehen', 'Benutzer und Einstellungen verwalten'] },
      'logout': { path: '/', steps: ['Klicken Sie Ihre Email oben', 'Klicken Sie "Logout"', 'Abmeldung bestätigen'] },
      'language': { path: '/', steps: ['Klicken Sie Globus-Symbol oben', 'Wählen Sie Ihre Sprache', 'Änderungen sofort angewendet'] },
      'theme': { path: '/', steps: ['Klicken Sie Sonne/Mond-Symbol oben', 'Zwischen dunkel/hell wechseln', 'Thema automatisch gespeichert'] },
      'search': { path: '/devices', steps: ['Gehen Sie zu "Devices" Seite', 'In Suchbox tippen', 'Ergebnisse automatisch gefiltert'] },
      'qr': { path: '/qphone', steps: ['Admin: Klicken Sie "QPhone" in Seitenleiste', 'QR-Code generieren', 'Mit Telefon scannen'] },
      'mobile': { path: '/qphone', steps: ['Gehen Sie zu "QPhone" Seite', 'Ngrok-Tunnel starten', 'QR mit Telefon scannen'] },
      'delete': { path: '/devices', steps: ['Gehen Sie zu "Devices"', 'Finden Sie die Maschine', 'Klicken Sie Mülleimer-Symbol zum Löschen'] },
      'upload': { path: '/upload', steps: ['Klicken Sie "Upload Data" in Seitenleiste', 'CSV-Datei wählen', 'Verarbeitung abwarten'] },
    }
  }
};

// Extended suggestions with categories
const SUGGESTION_CATEGORIES = {
  status: ['Health score?', 'Critical status?', 'Warning status?', 'RUL meaning?'],
  devices: ['Where are devices?', 'How to search?', 'View sensor data?', 'Download PDF?'],
  reports: ['Generate report?', 'View reports?', 'What is RUL?', 'Check alerts?'],
  help: ['How to find...', 'Where is...', 'Navigation help', 'App guide'],
};

// Navigation guide for common features
const NAVIGATION_GUIDE: Record<string, { path: string; steps: string[] }> = {
  'devices': {
    path: '/devices',
    steps: ['Click "Devices" in left sidebar', 'View list of all machines', 'Click any device for details']
  },
  'reports': {
    path: '/reports',
    steps: ['Click "Reports" in sidebar', 'Select a machine', 'Click "Generate Report"']
  },
  'alerts': {
    path: '/alerts',
    steps: ['Click "Alerts" in sidebar', 'View all notifications', 'Filter by severity']
  },
  'settings': {
    path: '/settings',
    steps: ['Click gear icon in top right', 'Change theme or language', 'Save preferences']
  },
  'sensor data': {
    path: '/device/:id/sensors',
    steps: ['Go to "Devices"', 'Click on a machine', 'Click "View Sensor Data" button']
  },
  'prediction': {
    path: '/device/:id/prediction',
    steps: ['Open device details', 'Click "Request Prediction"', 'View AI analysis']
  },
  'pdf': {
    path: '/device/:id',
    steps: ['Open any device', 'Look for "Download PDF" button', 'Click to download report']
  },
  'users': {
    path: '/dashboard',
    steps: ['Admin only: Click "Dashboard"', 'Select "Users" tab', 'Add/edit/remove users']
  },
  'admin': {
    path: '/dashboard',
    steps: ['Admin: Click "Dashboard" in sidebar', 'View statistics', 'Manage users and settings']
  },
  'logout': {
    path: '/',
    steps: ['Click your email in top right', 'Click "Logout"', 'Confirm to sign out']
  },
  'language': {
    path: '/',
    steps: ['Click globe icon in header', 'Select your language', 'Changes apply immediately']
  },
  'theme': {
    path: '/',
    steps: ['Click sun/moon icon in header', 'Toggle between dark/light', 'Theme saves automatically']
  },
  'search': {
    path: '/devices',
    steps: ['Go to "Devices" page', 'Type in search box', 'Results filter automatically']
  },
  'qr': {
    path: '/qphone',
    steps: ['Admin: Click "QPhone" in sidebar', 'Generate QR code', 'Scan with mobile device']
  },
  'mobile': {
    path: '/qphone',
    steps: ['Go to "QPhone" page', 'Start ngrok tunnel', 'Scan QR with phone']
  },
  'delete': {
    path: '/devices',
    steps: ['Go to "Devices"', 'Find the machine', 'Click trash icon to delete']
  },
  'upload': {
    path: '/upload',
    steps: ['Click "Upload Data" in sidebar', 'Select CSV file', 'Wait for processing']
  },
};

export default function ChatBot() {
  const { t, theme, language } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isDark = theme === 'dark';

  // Get translations for current language
  const lang = CHATBOT_TRANSLATIONS[language] || CHATBOT_TRANSLATIONS.en;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const getQuickResponse = (query: string): string | null => {
    const lowerQuery = query.toLowerCase();
    // Use responses from current language
    for (const [key, response] of Object.entries(lang.responses)) {
      if (lowerQuery.includes(key)) {
        return response;
      }
    }
    return null;
  };

  const getNavigationHelp = (query: string): string | null => {
    const lowerQuery = query.toLowerCase();
    
    // Check for navigation-related keywords in all supported languages
    const navKeywords = ['where', 'how to', 'find', 'go to', 'locate', 'access', 'open', 'navigate',
                         'أين', 'كيف', 'اين', 'finden', 'wo', 'dónde', 'cómo', 'où', 'comment'];
    const isNavQuery = navKeywords.some(keyword => lowerQuery.includes(keyword));
    
    if (!isNavQuery) return null;
    
    // Find matching navigation guide from current language
    for (const [key, guide] of Object.entries(lang.navigation)) {
      if (lowerQuery.includes(key)) {
        return `**${key.charAt(0).toUpperCase() + key.slice(1)}**\n\n📍 **${language === 'ar' ? 'الموقع:' : language === 'fr' ? 'Emplacement:' : language === 'es' ? 'Ubicación:' : language === 'de' ? 'Standort:' : 'Location:'}** ${guide.path}\n\n📝 **${language === 'ar' ? 'الخطوات:' : language === 'fr' ? 'Étapes:' : language === 'es' ? 'Pasos:' : language === 'de' ? 'Schritte:' : 'Steps:'}**\n${guide.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`;
      }
    }
    
    // If navigation query but no specific match, provide general guide
    if (isNavQuery) {
      return lang.responses['where'] || lang.responses['how to'] || lang.responses['find'];
    }
    
    return null;
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Check for quick responses first
    const quickResponse = getQuickResponse(userMessage.content);

    if (quickResponse) {
      setTimeout(() => {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: quickResponse,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setLoading(false);
      }, 500);
      return;
    }

    // Check for navigation help
    const navHelp = getNavigationHelp(userMessage.content);
    
    if (navHelp) {
      setTimeout(() => {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: navHelp,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setLoading(false);
      }, 500);
      return;
    }

    // Try to fetch from backend API with language parameter
    try {
      const token = getStoredAccessToken();
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          message: userMessage.content,
          language: language  // Send current app language
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.response || 'I apologize, I could not process your request at the moment.',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        // Fallback response if API fails
        const fallbackMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'I can help with maintenance-related questions. Try asking about:\n• Health scores\n• Maintenance schedules\n• Alerts and warnings\n• Machine diagnostics\n• Report generation',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, fallbackMessage]);
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I apologize, there was an error connecting to the server. Please try again later.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Initialize welcome message when language changes
  useEffect(() => {
    const currentLang = CHATBOT_TRANSLATIONS[language] || CHATBOT_TRANSLATIONS.en;
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: currentLang.welcome,
        timestamp: new Date(),
      },
    ]);
  }, [language]);

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: lang.cleared,
        timestamp: new Date(),
      },
    ]);
  };

  // Check if current language is RTL (Arabic)
  const isRTL = language === 'ar';

  return (
    <>
      {/* Floating Chat Button - switches side based on language */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 z-[9999] w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110 hover:shadow-purple-500/30 ${isRTL ? 'left-6' : 'right-6'}`}
        style={{
          background: 'linear-gradient(135deg, #7c3aed, #db2777)',
          boxShadow: '0 8px 30px rgba(124,58,237,0.5), 0 0 0 4px rgba(124,58,237,0.2)',
        }}
        aria-label="Open chat"
      >
        {isOpen ? (
          <X size={24} className="text-white" />
        ) : (
          <div className="relative">
            <MessageCircle size={24} className="text-white" />
            <div className={`absolute -top-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white ${isRTL ? '-left-1' : '-right-1'}`} />
          </div>
        )}
      </button>

      {/* Chat Window - switches side based on language */}
      {isOpen && (
        <div
          className={`fixed bottom-24 z-[9998] w-96 max-w-[calc(100vw-2rem)] rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${isRTL ? 'left-4 md:left-6' : 'right-4 md:right-6'}`}
          style={{
            background: isDark ? '#0f172a' : '#ffffff',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3 flex items-center justify-between"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #db2777)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <Bot size={18} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">{lang.title}</h3>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-white/80 text-xs">{lang.online}</span>
                </div>
              </div>
            </div>
            <button
              onClick={clearChat}
              className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              title={lang.clear}
            >
              <span className="text-white/80 text-xs">{lang.clear}</span>
            </button>
          </div>

          {/* Messages */}
          <div
            className="h-80 overflow-y-auto p-4 space-y-4"
            style={{
              background: isDark ? '#0f172a' : '#f8fafc',
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                    msg.role === 'user'
                      ? 'rounded-br-md'
                      : 'rounded-bl-md'
                  }`}
                  style={{
                    background:
                      msg.role === 'user'
                        ? 'linear-gradient(135deg, #7c3aed, #db2777)'
                        : isDark
                        ? 'rgba(255,255,255,0.1)'
                        : '#ffffff',
                    color: msg.role === 'user' ? '#ffffff' : isDark ? '#e2e8f0' : '#1e293b',
                    border:
                      msg.role === 'assistant'
                        ? `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`
                        : 'none',
                    boxShadow:
                      msg.role === 'assistant'
                        ? '0 2px 8px rgba(0,0,0,0.1)'
                        : '0 4px 15px rgba(124,58,237,0.3)',
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {msg.role === 'assistant' ? (
                      <Wrench size={12} className="text-purple-400" />
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-white/50" />
                    )}
                    <span className="text-xs opacity-70">
                      {msg.role === 'assistant' ? 'AI Assistant' : 'You'}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-line">{msg.content}</p>
                  <span className="text-xs opacity-50 mt-1 block">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div
                  className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.1)' : '#ffffff',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Wrench size={14} className="text-purple-400" />
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions - All Categories Combined */}
          <div
            className="px-3 py-2 flex gap-2 overflow-x-auto"
            style={{
              background: isDark ? '#1e293b' : '#f1f5f9',
              borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
            }}
          >
            {lang.suggestions.slice(0, 7).map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => {
                  setInput(suggestion);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all hover:scale-105"
                style={{
                  background: isDark ? 'rgba(124,58,237,0.2)' : 'rgba(124,58,237,0.1)',
                  color: '#a78bfa',
                  border: '1px solid rgba(124,58,237,0.3)',
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>

          {/* Input */}
          <div
            className="p-3 flex gap-2"
            style={{
              background: isDark ? '#0f172a' : '#ffffff',
              borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={lang.placeholder}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
              style={{
                background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                color: isDark ? '#e2e8f0' : '#1e293b',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
              }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-all disabled:opacity-50 hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, #7c3aed, #db2777)',
              }}
            >
              <Send size={18} className="text-white" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
