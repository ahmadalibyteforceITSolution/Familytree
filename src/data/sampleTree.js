/**
 * Generates a realistic 3-generation sample family tree with Urdu & mixed content
 * to demonstrate spouses, multiple generations, deceased ancestors, siblings, and notes.
 */
export function createSampleTreeData() {
  const now = new Date().toISOString()
  const treeId = 'tree_sample_' + Date.now()

  const p1 = 'p_grandpa_' + Date.now()
  const p2 = 'p_grandma_' + Date.now()
  const p3 = 'p_son1_' + Date.now()
  const p4 = 'p_son1_wife_' + Date.now()
  const p5 = 'p_daughter1_' + Date.now()
  const p6 = 'p_daughter1_husb_' + Date.now()
  const p7 = 'p_grandchild1_' + Date.now()
  const p8 = 'p_grandchild2_' + Date.now()
  const p9 = 'p_grandchild3_' + Date.now()

  const tree = {
    id: treeId,
    title: 'خاندانِ احمد — Ahmad Family',
    owner_id: 'local_owner',
    created_at: now,
    updated_at: now,
    root_person_id: p1,
  }

  const people = [
    {
      id: p1,
      tree_id: treeId,
      full_name: 'حاجی محمد احمد',
      gender: 'male',
      date_of_birth: '1938-04-12',
      date_of_birth_approx: '',
      is_deceased: true,
      date_of_death: '2016-11-05',
      date_of_death_approx: '',
      photo_url: '',
      description: 'خاندان کے بزرگ، لاہور میں مقیم رہے اور تعلیم کے شعبے سے وابستہ تھے۔ (Retired school headmaster, Lahore)',
      created_at: now,
      updated_at: now,
    },
    {
      id: p2,
      tree_id: treeId,
      full_name: 'زینب بیگم',
      gender: 'female',
      date_of_birth: '',
      date_of_birth_approx: '1943 کے قریب',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'ملتان سے تعلق، خاندان کی سرپرست۔',
      created_at: now,
      updated_at: now,
    },
    {
      id: p3,
      tree_id: treeId,
      full_name: 'طارق محمود احمد',
      gender: 'male',
      date_of_birth: '1965-08-20',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'سول انجینئر، اسلام آباد میں مقیم۔',
      created_at: now,
      updated_at: now,
    },
    {
      id: p4,
      tree_id: treeId,
      full_name: 'عائشہ طارق',
      gender: 'female',
      date_of_birth: '1970-02-14',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'معلمہ اور مصنفہ۔',
      created_at: now,
      updated_at: now,
    },
    {
      id: p5,
      tree_id: treeId,
      full_name: 'فاطمہ سلمان',
      gender: 'female',
      date_of_birth: '1969-10-03',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'ڈاکٹر، کراچی میں خدمات انجام دے رہی ہیں۔',
      created_at: now,
      updated_at: now,
    },
    {
      id: p6,
      tree_id: treeId,
      full_name: 'سلمان صدیقی',
      gender: 'male',
      date_of_birth: '1967-05-19',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'کاروباری شخصیت، کراچی۔',
      created_at: now,
      updated_at: now,
    },
    {
      id: p7,
      tree_id: treeId,
      full_name: 'بلال طارق',
      gender: 'male',
      date_of_birth: '1994-06-11',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'سافٹ ویئر انجینئر (Software Engineer)',
      created_at: now,
      updated_at: now,
    },
    {
      id: p8,
      tree_id: treeId,
      full_name: 'مریم طارق',
      gender: 'female',
      date_of_birth: '1998-09-25',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'آرکیٹیکٹ (Architect)',
      created_at: now,
      updated_at: now,
    },
    {
      id: p9,
      tree_id: treeId,
      full_name: 'حمزہ سلمان',
      gender: 'male',
      date_of_birth: '1997-01-30',
      date_of_birth_approx: '',
      is_deceased: false,
      date_of_death: '',
      date_of_death_approx: '',
      photo_url: '',
      description: 'میڈیکل کا طالب علم',
      created_at: now,
      updated_at: now,
    },
  ]

  let relIdx = 1
  const makeRel = (personId, relatedId, type) => ({
    id: `rel_sample_${Date.now()}_${relIdx++}`,
    tree_id: treeId,
    person_id: personId,
    related_person_id: relatedId,
    relationship_type: type,
    created_at: now,
  })

  const relationships = [
    // Grandparents spouse
    makeRel(p1, p2, 'spouse'),
    // Children of grandparents
    makeRel(p1, p3, 'parent_child'),
    makeRel(p2, p3, 'parent_child'),
    makeRel(p1, p5, 'parent_child'),
    makeRel(p2, p5, 'parent_child'),
    // Son 1 couple & children
    makeRel(p3, p4, 'spouse'),
    makeRel(p3, p7, 'parent_child'),
    makeRel(p4, p7, 'parent_child'),
    makeRel(p3, p8, 'parent_child'),
    makeRel(p4, p8, 'parent_child'),
    // Daughter 1 couple & child
    makeRel(p5, p6, 'spouse'),
    makeRel(p5, p9, 'parent_child'),
    makeRel(p6, p9, 'parent_child'),
  ]

  return { tree, people, relationships }
}
