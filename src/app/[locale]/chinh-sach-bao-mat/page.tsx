import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import JsonLd from '@/components/JsonLd';
import GoldDivider from '@/components/ui/GoldDivider';
import { HEAD_OFFICE, firmEmail } from '@/lib/address';

type Props = {
  params: Promise<{ locale: string }>;
};

// Container published for this site (docs/jurion-brand-standard.md §10). The
// GTM snippet itself lives in the locale layout; this page only describes it.
const GTM_CONTAINER = 'GTM-KVNHXDKV';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isVi = locale === 'vi';

  return {
    // No brand suffix — the locale layout's title template appends it.
    title: isVi ? 'Chính sách bảo mật' : 'Privacy Policy',
    description: isVi
      ? 'Chính sách bảo mật của website vothienhien.com: dữ liệu được thu thập qua biểu mẫu liên hệ, Google Tag Manager, cookie, lưu trữ trên Cloudflare và quyền của bạn đối với dữ liệu cá nhân.'
      : 'Privacy policy of vothienhien.com: data collected through the contact form, Google Tag Manager, cookies, hosting on Cloudflare and your rights over your personal data.',
    alternates: {
      canonical: isVi ? '/vi/chinh-sach-bao-mat' : '/en/privacy-policy',
      languages: {
        vi: '/vi/chinh-sach-bao-mat',
        en: '/en/privacy-policy',
        'x-default': '/vi/chinh-sach-bao-mat',
      },
    },
  };
}

function MailLink({ email }: { email: string }) {
  return (
    <a href={`mailto:${email}`} className="text-accent underline underline-offset-2 transition-colors hover:text-primary">
      {email}
    </a>
  );
}

/* Vietnamese text. The section "Google Tag Manager và cookie" is the wording
   set for every Phase 1 site on 24/11/2026; change it only with the owner. */
function PolicyVi({ email }: { email: string }) {
  return (
    <>
      <h2>Đơn vị chịu trách nhiệm</h2>
      <p>
        Website vothienhien.com giới thiệu hoạt động hành nghề của Luật sư Võ Thiện Hiển, Luật sư Điều hành Công ty Luật
        Jurion &amp; Partners. Công ty Luật Jurion &amp; Partners, có trụ sở chính tại {HEAD_OFFICE.vi.address}, chịu trách
        nhiệm đối với việc xử lý dữ liệu cá nhân được thu thập qua website này. Mọi yêu cầu liên quan đến dữ liệu cá nhân
        có thể gửi đến địa chỉ email <MailLink email={email} />.
      </p>

      <h2>Dữ liệu website thu thập và mục đích sử dụng</h2>
      <p>
        Khi bạn chỉ xem các trang của website, website không yêu cầu bạn cung cấp thông tin cá nhân và không có chức năng
        tạo tài khoản cho khách truy cập.
      </p>
      <p>
        Khi bạn gửi yêu cầu tư vấn qua biểu mẫu tại trang Liên hệ, website thu thập các thông tin bạn nhập: họ và tên,
        email, số điện thoại (không bắt buộc), loại vấn đề pháp lý, nội dung yêu cầu và ngôn ngữ ưu tiên. Cùng với yêu cầu,
        website ghi nhận thời điểm gửi và một số thông tin kỹ thuật do trình duyệt gửi kèm: địa chỉ trang mà từ đó bạn gửi
        biểu mẫu, ngôn ngữ cài đặt của trình duyệt và chuỗi nhận dạng trình duyệt (user agent). Các thông tin này được sử dụng để xem xét yêu cầu,
        liên hệ lại với bạn khi phù hợp và kiểm tra các yêu cầu gửi trùng lặp.
      </p>
      <p>
        Để hạn chế việc gửi biểu mẫu lặp lại nhiều lần, website sử dụng giá trị băm một chiều (hash) của địa chỉ IP và địa
        chỉ email; địa chỉ IP không được lưu cùng yêu cầu của bạn.
      </p>
      <p>
        Khi biểu mẫu đang hoạt động, trang Liên hệ sử dụng dịch vụ Cloudflare Turnstile, được tải từ máy chủ
        challenges.cloudflare.com, để xác minh rằng yêu cầu được gửi bởi người dùng và không phải bởi chương trình tự động.
        Cloudflare xử lý một số tín hiệu kỹ thuật từ trình duyệt của bạn cho mục đích xác minh này.
      </p>
      <p>
        Yêu cầu của bạn được lưu trong cơ sở dữ liệu riêng của website trên hạ tầng Cloudflare. Nhân sự phụ trách nhận
        thông báo có yêu cầu mới qua email được gửi bằng dịch vụ Gmail của Google; email thông báo chỉ gồm số tham chiếu và
        đường dẫn đăng nhập, không chứa thông tin của bạn. Chỉ người được phân quyền mới xem được nội dung yêu cầu, sau khi
        đăng nhập khu vực quản trị của website.
      </p>

      <h2>Google Tag Manager và cookie</h2>
      <p>
        Website sử dụng Google Tag Manager (GTM), dịch vụ của Google LLC, để quản lý tập trung các công cụ đo lường và phân
        tích hiệu quả website. Khi trang được tải, trình duyệt của bạn kết nối với máy chủ của Google tại
        www.googletagmanager.com để tải mã GTM; khi đó Google có thể nhận các thông tin kỹ thuật như địa chỉ IP, loại trình
        duyệt và địa chỉ trang đang xem. Bản thân GTM không đặt cookie.
      </p>
      <p>
        Tại ngày cập nhật chính sách này, vùng chứa GTM của website ({GTM_CONTAINER}) chưa kích hoạt công cụ đo lường hoặc
        quảng cáo nào. Vì vậy, website chưa ghi nhận số liệu truy cập và không đặt cookie phân tích hay cookie quảng cáo. Khi
        Công ty Luật Jurion &amp; Partners bổ sung công cụ đo lường thông qua GTM, chẳng hạn Google Analytics, chính sách
        này sẽ được cập nhật để nêu rõ tên công cụ, cookie được sử dụng, mục đích và thời hạn lưu trữ.
      </p>
      <p>
        Nội dung trao đổi tư vấn pháp luật, hồ sơ khách hàng và thông tin bảo mật của khách hàng không được đưa vào GTM hoặc
        bất kỳ hệ thống đo lường nào.
      </p>
      <p>
        Website sử dụng một cookie cần thiết tên NEXT_LOCALE để ghi nhớ ngôn ngữ bạn chọn (tiếng Việt hoặc tiếng Anh).
        Cookie này hết hạn khi bạn đóng trình duyệt và không được dùng để theo dõi. Cookie đăng nhập của khu vực quản trị
        (/admin) chỉ được cấp cho nhân sự có tài khoản; khách truy cập website không nhận cookie này.
      </p>
      <p>
        Bạn có thể chặn hoặc xóa cookie trong phần cài đặt của trình duyệt; website vẫn hoạt động bình thường.
      </p>

      <h2>Lưu trữ website</h2>
      <p>
        Website được vận hành trên nền tảng Cloudflare (Workers). Cloudflare xử lý địa chỉ IP và dữ liệu của từng yêu cầu
        truy cập để cung cấp và bảo vệ website. Google và Cloudflare có thể xử lý các dữ liệu kỹ thuật nêu trong chính sách
        này tại máy chủ đặt ngoài lãnh thổ Việt Nam. Phông chữ và hình ảnh của website được phục vụ từ chính website. Các liên kết
        đến Google Maps, Zalo, WhatsApp hoặc website khác chỉ mở dịch vụ tương ứng khi bạn nhấn vào liên kết đó.
      </p>

      <h2>Thời gian lưu giữ dữ liệu</h2>
      <p>
        Thông tin gửi qua biểu mẫu liên hệ được lưu giữ trong thời gian cần thiết để xem xét, phản hồi yêu cầu của bạn và để
        thực hiện các nghĩa vụ theo quy định của pháp luật.
      </p>

      <h2>Quyền của bạn</h2>
      <p>
        Theo quy định của pháp luật Việt Nam về bảo vệ dữ liệu cá nhân, bạn có các quyền, bao gồm: quyền được biết về việc
        xử lý dữ liệu cá nhân của mình, quyền truy cập, chỉnh sửa và yêu cầu xóa dữ liệu, quyền rút lại sự đồng ý và quyền
        phản đối việc xử lý dữ liệu; yêu cầu được xử lý theo quy định của pháp luật và nghĩa vụ nghề nghiệp của luật sư.
      </p>

      <h2>Liên hệ về dữ liệu cá nhân</h2>
      <p>
        Để thực hiện các quyền nêu trên hoặc đặt câu hỏi về chính sách này, vui lòng gửi email đến{' '}
        <MailLink email={email} />.
      </p>
    </>
  );
}

/* English text. The section "Google Tag Manager and cookies" is the wording
   set for every Phase 1 site on 24/11/2026; change it only with the owner. */
function PolicyEn({ email }: { email: string }) {
  return (
    <>
      <h2>Who is responsible</h2>
      <p>
        The website vothienhien.com presents the legal practice of Attorney Vo Thien Hien, Managing Partner of Jurion &amp; Partners.
        Jurion &amp; Partners, whose head office is at {HEAD_OFFICE.en.address}, is responsible for the processing of
        personal data collected through this website. Any request about personal data can be sent to{' '}
        <MailLink email={email} />.
      </p>

      <h2>What data the website collects and why</h2>
      <p>
        When you only browse the website, you are not asked for personal information, and there is no visitor account to
        create.
      </p>
      <p>
        When you send a consultation request through the form on the Contact page, the website collects what you enter: your
        full name, email address, phone number (optional), type of legal issue, message and preferred language. With the
        request, the website records the time it was sent and some technical information sent by your browser: the address
        of the page from which you sent the form, your browser&apos;s language setting and its identification string (user agent). This information is
        used to review your request, to contact you where appropriate and to detect duplicate submissions.
      </p>
      <p>
        To limit repeated submissions, the website uses a one-way hashed form of your IP address and email address; your IP
        address is not stored with your request.
      </p>
      <p>
        While the form is in operation, the Contact page uses Cloudflare Turnstile, loaded from challenges.cloudflare.com, to
        check that a request is sent by a person and not by an automated program. Cloudflare processes some technical signals
        from your browser for this check.
      </p>
      <p>
        Your request is stored in the website&apos;s own database on Cloudflare&apos;s infrastructure. The staff responsible
        are told of a new request by an email sent through Google&apos;s Gmail service; that email holds only a reference
        number and a sign-in link, and no details about you. Only people who have been granted access can read requests,
        after signing in to the website&apos;s administration area.
      </p>

      <h2>Google Tag Manager and cookies</h2>
      <p>
        This website uses Google Tag Manager (GTM), a service of Google LLC, to manage measurement and analytics tools in one
        place. When a page loads, your browser connects to Google&apos;s servers at www.googletagmanager.com to load the GTM
        code; Google may receive technical information such as your IP address, browser type and the address of the page you
        are viewing. GTM itself does not set cookies.
      </p>
      <p>
        As of the date of this policy, the website&apos;s GTM container ({GTM_CONTAINER}) does not activate any measurement
        or advertising tool. The website therefore records no visitor statistics and sets no analytics or advertising
        cookies. When Jurion &amp; Partners adds a measurement tool through GTM, such as Google Analytics, this policy will be
        updated to name the tool, the cookies it uses, their purpose and how long they are kept.
      </p>
      <p>
        The content of legal consultations, client files and confidential client information is never passed to GTM or to
        any measurement system.
      </p>
      <p>
        The website uses one necessary cookie, NEXT_LOCALE, to remember the language you chose (Vietnamese or English). It
        expires when you close your browser and is not used for tracking. Sign-in cookies for the administration area
        (/admin) are issued only to staff with an account; visitors to the website never receive them.
      </p>
      <p>You can block or delete cookies in your browser settings; the website keeps working.</p>

      <h2>Hosting</h2>
      <p>
        The website runs on Cloudflare (Workers). Cloudflare processes IP addresses and request data to serve and protect
        the website. Google and Cloudflare may process the technical data described in this policy on servers located
        outside Vietnam. The website&apos;s fonts and images are served from the website itself. Links to Google Maps, Zalo,
        WhatsApp or other websites open those services only when you select them.
      </p>

      <h2>How long data is kept</h2>
      <p>
        Information sent through the contact form is kept for as long as needed to review and respond to your request and to
        meet legal obligations.
      </p>

      <h2>Your rights</h2>
      <p>
        Under Vietnamese law on personal data protection, you have rights including the right to be informed about the
        processing of your personal data, to access and correct it, to ask for it to be deleted, to withdraw your consent
        and to object to its processing; requests are handled in accordance with the law and a lawyer&apos;s professional
        obligations.
      </p>

      <h2>Privacy contact</h2>
      <p>
        To exercise these rights or to ask about this policy, please email <MailLink email={email} />.
      </p>
    </>
  );
}

/* Privacy policy in the site's interior-page layout: dark hero, then the
   policy set in the article body typography on the light background. */
export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isVi = locale === 'vi';
  const email = firmEmail(locale);
  const path = isVi ? 'chinh-sach-bao-mat' : 'privacy-policy';

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: isVi ? 'Chính sách bảo mật' : 'Privacy Policy',
      url: `https://vothienhien.com/${locale}/${path}`,
      inLanguage: locale,
      dateModified: '2026-11-24',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: isVi ? 'Trang chủ' : 'Home', item: `https://vothienhien.com/${locale}` },
        { '@type': 'ListItem', position: 2, name: isVi ? 'Chính sách bảo mật' : 'Privacy Policy', item: `https://vothienhien.com/${locale}/${path}` },
      ],
    },
  ];

  return (
    <>
      <JsonLd data={jsonLd} />

      {/* Hero */}
      <section className="relative bg-primary text-white py-24 md:py-32">
        <div className="absolute inset-0 bg-gradient-to-b from-primary via-secondary to-primary opacity-90" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <span className="text-sm uppercase tracking-[0.3em] text-accent font-medium">
            {isVi ? 'Quyền riêng tư' : 'Privacy'}
          </span>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-bold mt-6 mb-4">
            {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
          </h1>
          <p className="text-xl text-white/70 max-w-2xl mx-auto">
            {isVi
              ? 'Chính sách này cho biết website thu thập những dữ liệu nào, sử dụng vào mục đích gì, được lưu trữ ở đâu và bạn có những quyền gì đối với dữ liệu cá nhân của mình.'
              : 'This policy explains what data the website collects, what it is used for, where it is stored and what rights you have over your personal data.'}
          </p>
          <p className="mt-4 text-sm text-white/60">
            {isVi ? 'Cập nhật lần cuối: 26/11/2026' : 'Last updated: 26 November 2026'}
          </p>
          <div className="flex justify-center mt-6">
            <GoldDivider width="w-24 mx-auto" />
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-background">
        <div className="max-w-3xl mx-auto px-6">
          <div className="article-body">
            {isVi ? <PolicyVi email={email} /> : <PolicyEn email={email} />}
          </div>
        </div>
      </section>
    </>
  );
}
