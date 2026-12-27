import { nothingElseSent, Page, play, sent, setUp, signIn } from '../../../testing/page';
import { person, photo } from '../../../testing/samples';
import { FooterComponent } from '../../footer/footer.component';
import { WelcomeComponent } from '../welcome/welcome.component';
import { SignupComponent } from './signup.component';

describe('SignupComponent', () => {
  let page: Page;

  const open = () => {
    signIn();
    setUp([{ path: 'signup', component: SignupComponent }], [SignupComponent, WelcomeComponent, FooterComponent]);
    page = new Page().visit('/signup');
  };
  const fillIn = () => page
    .type('First name', 'Maya').type('Last name', 'Rao').type('Email', 'maya@example.com').type('Phone number', '617 555 0100')
    .type('Password', 'a password').type('Password again', 'a password');
  const agree = () => {
    page.field('I agree').click();
    page.settle();
  };

  it('asks for what is missing before it sends anything', play(() => {
    open();
    fillIn().type('Last name', '').press('Create account');
    expect(page.problemWith('Last name')).toBe('Please enter your last name');
    expect(page.text).toContain('Please agree before you continue');
    nothingElseSent();
  }));

  it('wants the same password twice', play(() => {
    open();
    fillIn().type('Password again', 'another password');
    agree();
    page.press('Create account');
    expect(page.problemWith('Password again')).toBe('The two passwords are different');
    nothingElseSent();
  }));

  it('wants a password that is long enough', play(() => {
    open();
    fillIn().type('Password', 'short').type('Password again', 'short');
    agree();
    page.press('Create account');
    expect(page.problemWith('Password')).toBe('Use 8 characters or more');
    nothingElseSent();
  }));

  it('says when there is already an account', play(() => {
    open();
    fillIn();
    agree();
    page.press('Create account').refuse('POST', '/signup', 400, 'Email exists already!');
    expect(page.text).toContain('There is already an account with this email.');
    expect(page.field('Email').value).toBe('maya@example.com');
  }));

  it('takes a photo of them along', play(() => {
    open();
    fillIn();
    agree();
    page.choose('Choose a photo', photo('me.heic', 'image/heic'));
    expect(page.text).toContain('Please choose a JPEG or PNG photo');
    page.choose('Choose a photo', photo()).press('Remove').choose('Choose a photo', photo());
    expect(page.find('[alt="The photo you chose"]')).toBeTruthy();
    page.press('Create account');
    expect(sent('POST', '/signup').request.body.get('imageFile').type).toBe('image/png');
  }));

  describe('for a recruiter', () => {
    let form: FormData;

    beforeEach(play(() => {
      open();
      fillIn();
      agree();
      page.field('A recruiter').click();
      page.settle().type('Company', 'Northwind').type('Your job title', 'Recruiter').type('City', 'Boston').press('Create account');
      const request = sent('POST', '/signup');
      form = request.request.body;
      request.flush(person(1, 'Maya Rao', { roles: [{ name: 'RECRUITER' }] as any }), { headers: { Authorization: 'a token' } });
      page.settle();
    }));

    it('sends where they recruit and signs them in', async () => {
      const account = await new Response(form.get('object') as Blob).json();
      expect(account).toEqual(jasmine.objectContaining({ signupRole: 'RECRUITER', name: 'Maya', currentCompany: 'Northwind', city: 'Boston' }));
      expect(form.has('imageFile')).toBeFalse();
      expect(page.address).toBe('/recruiter/dashboard');
    });
  });
});
