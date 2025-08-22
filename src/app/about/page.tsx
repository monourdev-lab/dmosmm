import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Heart, Target, Users, Award, Globe, Zap, Shield, Star } from 'lucide-react';

const team = [
  {
    name: 'أحمد محمد',
    nameEn: 'Ahmed Mohammed',
    role: 'المؤسس والرئيس التنفيذي',
    roleEn: 'Founder & CEO',
    bio: 'مصمم جرافيك بخبرة 10+ سنوات، أسس دكان مصمم لحل مشكلة تكلفة الملفات التصميمية العالية',
    image: '/team/ceo.jpg',
    social: {
      twitter: '#',
      linkedin: '#'
    }
  },
  {
    name: 'سارة أحمد',
    nameEn: 'Sara Ahmed',
    role: 'مديرة التقنية',
    roleEn: 'CTO',
    bio: 'مهندسة برمجيات متخصصة في تطوير المنصات الرقمية وأنظمة الدفع الآمنة',
    image: '/team/cto.jpg',
    social: {
      twitter: '#',
      linkedin: '#'
    }
  },
  {
    name: 'محمد علي',
    nameEn: 'Mohammed Ali',
    role: 'مدير التسويق',
    roleEn: 'Marketing Director',
    bio: 'خبير تسويق رقمي متخصص في نمو المنصات الإبداعية والتقنية',
    image: '/team/marketing.jpg',
    social: {
      twitter: '#',
      linkedin: '#'
    }
  }
];

const values = [
  {
    icon: Heart,
    title: 'شغف الإبداع',
    description: 'نؤمن بأن الإبداع لا يجب أن يكون مكلفاً. نسعى لجعل الملفات التصميمية في متناول الجميع.'
  },
  {
    icon: Shield,
    title: 'الثقة والأمان',
    description: 'جميع معاملاتنا آمنة ومشفرة. نحترم خصوصيتك ونحمي بياناتك بأعلى معايير الأمان.'
  },
  {
    icon: Zap,
    title: 'السرعة والكفاءة',
    description: 'نوفر تحميل فوري للملفات بجودة عالية مع واجهة استخدام سهلة وسريعة.'
  },
  {
    icon: Users,
    title: 'المجتمع الإبداعي',
    description: 'نخدم مجتمعاً متنوعاً من المصممين والمبدعين في جميع أنحاء الوطن العربي.'
  }
];

const achievements = [
  {
    icon: Users,
    number: '10,000+',
    title: 'مستخدم نشط'
  },
  {
    icon: Globe,
    number: '25+',
    title: 'موقع مدعوم'
  },
  {
    icon: Award,
    number: '500K+',
    title: 'ملف محمل'
  },
  {
    icon: Star,
    number: '4.9/5',
    title: 'تقييم العملاء'
  }
];

export default function AboutPage() {
  return (
    <>
      <Header />
      
      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary-50 via-white to-blue-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
                من نحن
              </h1>
              <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                نحن فريق من المبدعين والتقنيين المتحمسين لجعل الإبداع في متناول الجميع
              </p>
            </div>

            {/* Mission Statement */}
            <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 mb-16">
              <div className="text-center mb-8">
                <Target className="w-16 h-16 text-blue-500 mx-auto mb-6" />
                <h2 className="text-3xl font-bold text-gray-900 mb-4">رسالتنا</h2>
              </div>
              <p className="text-lg text-gray-700 leading-relaxed text-center max-w-4xl mx-auto">
                في دكان مصمم، نؤمن بأن الإبداع لا يجب أن يكون مكلفاً. رسالتنا هي توفير وصول سهل وميسور 
                التكلفة للملفات التصميمية عالية الجودة من أشهر المواقع العالمية، مما يمكن المصممين والمبدعين 
                العرب من إنتاج أعمال استثنائية دون الحاجة لدفع مبالغ باهظة.
              </p>
            </div>
          </div>
        </section>

        {/* Our Story */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">قصتنا</h2>
                <div className="space-y-6">
                  <p className="text-gray-700 leading-relaxed">
                    بدأت فكرة دكان مصمم في عام 2023 عندما واجه مؤسسنا أحمد محمد تحدياً مشتركاً بين 
                    المصممين العرب - التكلفة العالية للحصول على ملفات تصميمية جودة عالية من المواقع العالمية.
                  </p>
                  <p className="text-gray-700 leading-relaxed">
                    كمصمم جرافيك يعمل مع عملاء متنوعين، كان أحمد يدفع مئات الدولارات شهرياً للحصول على 
                    الصور والفيديوهات والملفات الصوتية اللازمة لمشاريعه. هنا وُلدت الفكرة - لماذا لا نجعل 
                    هذه الملفات متاحة بأسعار معقولة للجميع؟
                  </p>
                  <p className="text-gray-700 leading-relaxed">
                    بدأنا برؤية بسيطة: جعل الإبداع في متناول الجميع. واليوم، نفخر بخدمة أكثر من 10,000 
                    مصمم ومبدع عربي، ونوفر الوصول لأكثر من 25 موقعاً عالمياً بأسعار لا تقارن.
                  </p>
                </div>
              </div>
              <div className="relative">
                <img
                  src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDUwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI1MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yNTAgMTUwTDMwMCAxMDBMMzAwIDIwMEwyNTAgMTUwWiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNMjUwIDE1MEwyMDAgMTAwTDIwMCAyMDBMMjUwIDE1MFoiIGZpbGw9IiM2QjcyODAiLz4KPHN2Zz4K'
                  alt="قصة دكان مصمم"
                  className="rounded-2xl shadow-2xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">قيمنا</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                القيم التي نؤمن بها وتوجه عملنا في خدمة المجتمع الإبداعي العربي
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {values.map((value, index) => {
                const Icon = value.icon;
                return (
                  <div
                    key={index}
                    className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-shadow text-center"
                  >
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">
                      {value.title}
                    </h3>
                    <p className="text-gray-600 leading-relaxed">
                      {value.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Achievements */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">إنجازاتنا</h2>
              <p className="text-lg text-gray-600">
                أرقام تعكس ثقة عملائنا ونجاحنا في خدمة المجتمع الإبداعي
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {achievements.map((achievement, index) => {
                const Icon = achievement.icon;
                return (
                  <div
                    key={index}
                    className="text-center p-6 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl"
                  >
                    <Icon className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                    <div className="text-4xl font-bold text-gray-900 mb-2">
                      {achievement.number}
                    </div>
                    <div className="text-lg text-gray-600">
                      {achievement.title}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">فريقنا</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                تعرف على الأشخاص المبدعين وراء دكان مصمم والذين يعملون على تحقيق رؤيتنا
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {team.map((member, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-shadow text-center"
                >
                  <img
                    src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgdmlld0JveD0iMCAwIDEyOCAxMjgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxjaXJjbGUgY3g9IjY0IiBjeT0iNjQiIHI9IjY0IiBmaWxsPSIjMzc4MEY2Ii8+CjxjaXJjbGUgY3g9IjY0IiBjeT0iNDgiIHI9IjIwIiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMjQgMTEyQzI0IDk2LjIgMzMuNiA4My4yIDQ4IDgwQzQ4IDgwIDU2IDc4IDY0IDc4QzcyIDc4IDgwIDgwIDgwIDgwQzk0LjQgODMuMiAxMDQgOTYuMiAxMDQgMTEySDI0WiIgZmlsbD0id2hpdGUiLz4KPHN2Zz4K'
                    alt={member.name}
                    className="w-32 h-32 rounded-full mx-auto mb-6 object-cover"
                  />
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">
                    {member.name}
                  </h3>
                  <p className="text-blue-600 font-medium mb-4">
                    {member.role}
                  </p>
                  <p className="text-gray-600 text-sm leading-relaxed mb-6">
                    {member.bio}
                  </p>
                  <div className="flex justify-center space-x-4 space-x-reverse">
                    <a
                      href={member.social.twitter}
                      className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-200 transition-colors"
                      aria-label="Twitter"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M6.29 18.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0020 3.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.073 4.073 0 01.8 7.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 010 16.407a11.616 11.616 0 006.29 1.84" />
                      </svg>
                    </a>
                    <a
                      href={member.social.linkedin}
                      className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-200 transition-colors"
                      aria-label="LinkedIn"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M16.338 16.338H13.67V12.16c0-.995-.017-2.277-1.387-2.277-1.39 0-1.601 1.086-1.601 2.207v4.248H8.014v-8.59h2.559v1.174h.037c.356-.675 1.227-1.387 2.526-1.387 2.703 0 3.203 1.778 3.203 4.092v4.711zM5.005 6.575a1.548 1.548 0 11-.003-3.096 1.548 1.548 0 01.003 3.096zm-1.337 9.763H6.34v-8.59H3.667v8.59zM17.668 1H2.328C1.595 1 1 1.581 1 2.298v15.403C1 18.418 1.595 19 2.328 19h15.34c.734 0 1.332-.582 1.332-1.299V2.298C19 1.581 18.402 1 17.668 1z" />
                      </svg>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Vision */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl p-12 text-center text-white">
              <Globe className="w-16 h-16 mx-auto mb-6 opacity-90" />
              <h2 className="text-3xl font-bold mb-6">رؤيتنا للمستقبل</h2>
              <p className="text-xl leading-relaxed max-w-4xl mx-auto mb-8">
                نطمح لأن نكون المنصة الأولى في الوطن العربي لتوفير الملفات التصميمية، 
                ونسعى لتمكين المبدعين العرب من إنتاج محتوى عالمي المستوى بتكلفة معقولة. 
                هدفنا هو بناء جسر بين الإبداع العربي والموارد التصميمية العالمية.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-3xl font-bold mb-2">2024</div>
                  <div className="text-blue-100">توسيع الخدمات</div>
                </div>
                <div>
                  <div className="text-3xl font-bold mb-2">2025</div>
                  <div className="text-blue-100">منتجات جديدة</div>
                </div>
                <div>
                  <div className="text-3xl font-bold mb-2">2026</div>
                  <div className="text-blue-100">توسع إقليمي</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              انضم إلى مجتمعنا الإبداعي
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              كن جزءاً من رحلتنا لجعل الإبداع في متناول الجميع
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/auth/signup"
                className="bg-blue-500 text-white px-8 py-4 rounded-xl font-semibold hover:bg-blue-600 transition-colors"
              >
                ابدأ مجاناً
              </a>
              <a
                href="/contact"
                className="border border-blue-500 text-blue-500 px-8 py-4 rounded-xl font-semibold hover:bg-blue-50 transition-colors"
              >
                تواصل معنا
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
