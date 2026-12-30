import type { PostSection } from './posts';

/* The SCUDEM story. Every text has an English (en) and a Vietnamese (vi) version.
 * Only English is shown; set `bilingual: true` on the post in posts.ts to bring the language switch back. */
export const scudemSections: PostSection[] = [
  {
    heading: { en: 'What is SCUDEM?', vi: 'SCUDEM là gì?' },
    text: {
      en: `SCUDEM stands for Student Challenge Using Differential Equations Modeling. It is an international contest organized by COMAP for high school and university students. Teams of three pick one of three real-world problems and describe it with differential equations.

There is no written exam. The 2026 challenge ran from October 16 to November 10, and each team explained its model in a video of at most ten minutes. At least three judges review every video and award one of three levels: Outstanding, Meritorious or Successful.`,
      vi: `SCUDEM là viết tắt của Student Challenge Using Differential Equations Modeling, cuộc thi mô hình hóa bằng phương trình vi phân dành cho học sinh và sinh viên quốc tế, do tổ chức COMAP điều hành. Mỗi đội ba người chọn một trong ba bài toán thực tế rồi mô tả nó bằng phương trình vi phân.

Cuộc thi không có bài thi viết. Mùa 2026 diễn ra từ 16/10 đến 10/11, và mỗi đội trình bày mô hình của mình trong một video dài tối đa mười phút. Mỗi video được ít nhất ba giám khảo chấm và xếp vào một trong ba mức: Outstanding, Meritorious hoặc Successful.`,
    },
  },
  {
    heading: { en: 'Where I started', vi: 'Lời tựa' },
    text: {
      en: `I was a Mathematics major at the High School for the Gifted, and I have always been drawn to the way mathematics can be applied to solve real problems. I was lucky to discover the PiMA summer camp, where I met older students and friends who share that passion.`,
      vi: `Bản thân mình vốn là một học sinh Chuyên Toán trường Phổ thông Năng khiếu. Mình luôn rất hứng thú với cách toán học được ứng dụng để giải quyết các vấn đề thực tiễn. May mắn thay, mình được biết đến Trại hè PiMA, nơi mình kết nối với các anh chị và các bạn có chung niềm đam mê.`,
    },
  },
  {
    heading: { en: 'Digging in the dark', vi: 'Đào bới trong bóng tối' },
    text: {
      en: `In late 2026 I teamed up with two other PiMA members, Dang Nguyen Gia Huy and Doan Cong Loc, to enter SCUDEM. We chose Problem B: modeling how a group of animals forages for food.

It was my first time in a contest of international scale. I felt lost and did not know where to begin. As a first-year student, I did not have a strong foundation in university mathematics either. We were walking almost in the dark, digging and digging without finding a model that truly held together.`,
      vi: `Vào cuối năm 2026, mình lập team với hai thành viên khác của PiMA là Đặng Nguyễn Gia Huy và Đoàn Công Lộc để tham gia SCUDEM. Nhóm mình chọn Problem B: mô hình hóa quá trình kiếm ăn theo nhóm của động vật.

Lần đầu tham gia một cuộc thi có quy mô quốc tế như vậy, mình thực sự rất bỡ ngỡ và không biết bắt đầu từ đâu. Mình cũng chưa có nền tảng quá vững về toán đại học vì chỉ mới là sinh viên năm nhất. Nhóm mình đã đi gần như trong bóng tối, cứ đào bới mà không tìm thấy một mô hình thực sự chặt chẽ.`,
    },
  },
  {
    heading: { en: "Newton's law, for monkeys", vi: 'Định luật Newton cho loài khỉ' },
    text: {
      en: `What I came to understand is that every model, whatever it becomes later, has to grow from the most basic one. Then a teammate suggested something creative: use Newton's second law.

We imagined two spider monkeys searching a forest. They split up to cover more ground and call to each other when they find fruit. But calls fade with distance, and not every call is true. We treated each motivation as a force that pushes or pulls a monkey, and the whole story fit into one equation.`,
      vi: `Mình hiểu ra rằng bất kể mô hình nào cũng phải bắt đầu từ một mô hình gốc căn bản nhất. Rồi một thành viên trong nhóm đề xuất một ý tưởng rất sáng tạo: dùng định luật II Newton cho bài toán này.

Nhóm mình hình dung hai con khỉ nhện đang tìm thức ăn trong rừng. Chúng tách nhau ra để tìm được rộng hơn, và gọi nhau khi thấy trái cây. Nhưng tiếng gọi nhỏ dần theo khoảng cách, và không phải tiếng gọi nào cũng thật. Mỗi động cơ của con khỉ được xem như một lực kéo hoặc đẩy, và cả câu chuyện gói lại trong một phương trình.`,
    },
    equation: [
      { math: '<mi>m</mi><mfrac><mrow><msup><mi>d</mi><mn>2</mn></msup><msub><mi>x</mi><mi>i</mi></msub></mrow><mrow><mi>d</mi><msup><mi>t</mi><mn>2</mn></msup></mrow></mfrac>' },
      { math: '<mo>+</mo><mi>δ</mi><mfrac><mrow><mi>d</mi><msub><mi>x</mi><mi>i</mi></msub></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac>' },
      {
        math: '<mo>=</mo><msub><mi>F</mi><mtext>spread</mtext></msub>',
        name: { en: 'Spread', vi: 'Giữ khoảng cách' },
        meaning: { en: 'Keeps the two monkeys at a comfortable distance, neither too close nor out of touch.', vi: 'Giữ hai con khỉ ở khoảng cách dễ chịu, không quá gần cũng không mất liên lạc.' },
      },
      {
        math: '<mo>+</mo><msub><mi>F</mi><mtext>food</mtext></msub>',
        name: { en: 'Food', vi: 'Thức ăn' },
        meaning: { en: 'Pulls a monkey toward the real fruit. The more it knows, the stronger the pull.', vi: 'Kéo con khỉ về phía trái cây thật. Càng biết nhiều thông tin thì lực kéo càng mạnh.' },
      },
      {
        math: '<mo>+</mo><msub><mi>F</mi><mtext>false</mtext></msub>',
        name: { en: 'Lies', vi: 'Tin giả' },
        meaning: { en: 'Pulls it toward an empty spot, because its partner lied to keep the food.', vi: 'Kéo nó về một chỗ trống không, vì bạn nó nói dối để giữ thức ăn cho riêng mình.' },
      },
      {
        math: '<mo>+</mo><mi>σ</mi><mi>d</mi><msub><mi>W</mi><mi>i</mi></msub><mo>(</mo><mi>t</mi><mo>)</mo>',
        name: { en: 'Chance', vi: 'Ngẫu nhiên' },
        meaning: { en: 'Random wandering while it searches.', vi: 'Những bước đi ngẫu nhiên trong lúc tìm kiếm.' },
      },
    ],
  },
  {
    heading: { en: 'Try it yourself', vi: 'Thử tự chơi' },
    text: {
      en: `This is our model, solved live in your browser with the same equations and numbers as in our slides. Move a slider and both paths change at once. Then press Play to follow the monkeys through 200 seconds in the forest.

Start with honesty. Pull it down to zero and watch the blue monkey turn away from fruit it had almost reached.`,
      vi: `Đây là mô hình của nhóm mình, được giải ngay trong trình duyệt của bạn với đúng các phương trình và con số trong slide. Kéo một thanh trượt là cả hai đường đi thay đổi ngay. Rồi bấm Play để theo hai con khỉ suốt 200 giây trong rừng.

Hãy bắt đầu với sự trung thực. Kéo nó về 0 và xem con khỉ xanh quay lưng với trái cây mà nó đã gần tới.`,
    },
    simulation: true,
  },
  {
    heading: { en: 'What the monkeys taught us', vi: 'Những con khỉ đã dạy tụi mình điều gì' },
    text: {
      en: `We ran the model on a computer to see how detail, honesty and distance change the search. Honesty turned out to matter most, then the level of detail, then distance.

The model is still a simplification. Real monkeys have memories, real forests have more than two food patches, and honesty is never a constant.`,
      vi: `Nhóm mình chạy mô phỏng trên máy tính để xem độ chi tiết, sự trung thực và khoảng cách ảnh hưởng đến việc kiếm ăn ra sao. Kết quả là sự trung thực quan trọng nhất, rồi đến độ chi tiết, sau cùng mới là khoảng cách.

Mô hình này vẫn là một sự đơn giản hóa. Khỉ thật có trí nhớ, rừng thật có nhiều hơn hai điểm thức ăn, và sự trung thực thì không bao giờ là hằng số.`,
    },
    figures: [
      {
        file: 'simulation.png',
        caption: {
          en: 'One liar (red) and one honest monkey (blue). The honest one almost reaches the fruit, then turns back toward the empty spot its partner made up.',
          vi: 'Một con nói dối (đỏ) và một con trung thực (xanh). Con trung thực gần tới chỗ có trái cây thì quay ngược về phía chỗ trống mà bạn nó bịa ra.',
        },
      },
      {
        file: 'detail.png',
        caption: {
          en: 'Time to find food against how detailed a call is. A medium level, around 0.3, is fastest: too much detail makes a call harder to hear.',
          vi: 'Thời gian tìm thấy thức ăn theo độ chi tiết của tiếng gọi. Mức vừa phải, khoảng 0,3, là nhanh nhất: quá chi tiết thì tiếng gọi lại khó nghe hơn.',
        },
      },
      {
        file: 'honesty.png',
        caption: {
          en: 'Foraging efficiency against honesty. When half the messages are lies, efficiency falls 37% at 20 m but only 15% at 60 m.',
          vi: 'Hiệu quả kiếm ăn theo độ trung thực. Khi một nửa thông tin là giả, hiệu quả giảm 37% ở khoảng cách 20 m nhưng chỉ giảm 15% ở 60 m.',
        },
      },
      {
        file: 'factors.png',
        caption: {
          en: 'Changing one factor at a time while the other two stay at the base case.',
          vi: 'Thay đổi từng yếu tố một, giữ nguyên hai yếu tố còn lại.',
        },
      },
    ],
  },
  {
    heading: { en: 'The end of the road, and a beginning', vi: 'Cuối chặng đường, và một khởi đầu' },
    text: {
      en: `Working together was not always easy, but we made it to the end of the road and finished our model.

Being named Meritorious Winner is an honor for me. When I think of that result, I also think of the days when we had nothing but questions and a page that would not turn into a model. I used to believe I needed to know enough mathematics before I could begin. SCUDEM showed me that beginning is how I learn it.

I am still a first-year student with a great deal left to learn. But I am no longer so afraid of the dark, and that makes me want to go further into mathematics.`,
      vi: `Dù quá trình hợp tác có nhiều khó khăn, nhóm mình đã đi đến cuối chặng đường và cho ra thành phẩm.

Được Meritorious Winner với mình là một vinh dự. Nghĩ về kết quả đó, mình cũng nhớ những ngày cả nhóm chỉ có câu hỏi và một trang giấy mãi chưa thành mô hình. Mình từng nghĩ phải giỏi toán đủ rồi mới được bắt đầu. SCUDEM cho mình thấy chính việc bắt đầu mới là cách để học.

Mình vẫn chỉ là một sinh viên năm nhất còn rất nhiều điều phải học. Nhưng mình không còn sợ bóng tối nhiều như trước, và đó là động lực để mình khám phá toán học xa hơn nữa.`,
    },
  },
  {
    heading: { en: 'Watch our presentation', vi: 'Xem phần trình bày của nhóm' },
    text: {
      en: `The full model, the parameters and the references are in our video and slides.`,
      vi: `Toàn bộ mô hình, tham số và tài liệu tham khảo có trong video và slide của nhóm.`,
    },
    video: { youtubeId: 'rUGdUe9s1kM', thumbnail: 'video.jpg', title: 'SCUDEM XI 2026, Problem B, Team 26022' },
    links: [
      {
        href: 'https://drive.google.com/file/d/1rAXB1w4txFCkZLSEKoYeVhXIqg0wJILP/view?usp=sharing',
        label: { en: 'Open the slides', vi: 'Mở slide' },
      },
    ],
  },
];
