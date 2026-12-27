import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { person, role } from '../../testing/samples';
import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  const people = () => [person(1, 'Ada Admin', { roles: [role('ADMIN')] }), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];
  let page: Page;

  const open = (...roles: string[]) => {
    signIn(1, ...roles);
    setUp([{ path: 'admin', component: AdminComponent }], [AdminComponent]);
    page = new Page().visit('/admin');
  };

  it('sends everyone else to their own start page', play(() => {
    open('PROFESSIONAL');
    expect(page.address).toBe('/feed');
    nothingElseSent();
  }));

  it('lists everyone; administrators can’t be picked', play(() => {
    open('ADMIN');
    page.answer('GET', '/admin/users', people());
    expect(page.texts('app-person strong')).toEqual(['Ada Admin', 'Priya Nair', 'Tomas Berg']);
    page.field('Select everyone').click();
    page.settle();
    expect(page.text).toContain('3 people, 2 selected');
  }));

  describe('download', () => {
    let saved: Blob;
    let name: string;

    beforeEach(() => {
      saved = null;
      spyOn(URL, 'createObjectURL').and.callFake((blob: Blob) => {
        saved = blob;
        return '#';
      });
      spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function(this: HTMLAnchorElement) {
        name = this.download;
      });
    });

    it('waits until someone is selected', play(() => {
      open('ADMIN');
      page.answer('GET', '/admin/users', people()).press('Download JSON');
      expect(page.text).toContain('Select at least one person first.');
      expect(saved).toBeNull();
      nothingElseSent();
    }));

    it('says so when the records didn’t arrive, and can be tried again', play(() => {
      open('ADMIN');
      page.answer('GET', '/admin/users', people()).field('Select Priya Nair').click();
      page.settle().press('Download JSON').refuse('POST', '/admin/users/export');
      expect(toast()).toBe('The download didn’t start. Please try again.');
      expect(page.control('Download JSON').disabled).toBeFalse();
    }));

    describe('of the people who are selected', () => {
      beforeEach(play(() => {
        open('ADMIN');
        page.answer('GET', '/admin/users', people());
        page.field('Select Priya Nair').click();
        page.settle().press('Download JSON');
        const request = sent('POST', '/admin/users/export');
        expect(request.request.body).toEqual({ ids: [2] });
        request.flush([{ id: 2, name: 'Priya' }]);
        page.settle();
      }));

      it('saves their records', async () => {
        expect(name).toBe('users.json');
        expect((await new Response(saved).json()).map((each: any) => each.name)).toEqual(['Priya']);
      });
    });
  });
});
