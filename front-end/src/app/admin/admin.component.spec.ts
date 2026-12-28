import { TestRequest } from '@angular/common/http/testing';
import { nothingElseSent, Page, play, sent, setUp, signIn, toast } from '../../testing/page';
import { person, role } from '../../testing/samples';
import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  const people = () => [person(1, 'Ada Admin', { roles: [role('ADMIN')] }), person(2, 'Priya Nair'), person(3, 'Tomas Berg')];
  let page: Page;

  const open = () => {
    signIn(1, 'ADMIN');
    setUp([{ path: 'admin', component: AdminComponent }], [AdminComponent]);
    page = new Page().visit('/admin');
  };

  it('lists everyone; administrators can’t be picked', play(() => {
    open();
    page.answer('GET', '/admin/users', people());
    expect(page.texts('app-person strong')).toEqual(['Ada Admin', 'Priya Nair', 'Tomas Berg']);
    page.field('Select everyone').click();
    page.settle();
    expect(page.text).toContain('3 people, 2 selected');
  }));

  describe('download', () => {
    let saved: Blob;
    let name: string;
    let started: Promise<void>;

    beforeEach(() => {
      saved = null;
      spyOn(URL, 'createObjectURL').and.callFake((blob: Blob) => {
        saved = blob;
        return '#';
      });
      started = new Promise((done) => spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function(this: HTMLAnchorElement) {
        name = this.download;
        done();
      }));
    });

    it('waits until someone is selected', play(() => {
      open();
      page.answer('GET', '/admin/users', people()).press('Download JSON');
      expect(page.text).toContain('Select at least one person first.');
      expect(saved).toBeNull();
      nothingElseSent();
    }));

    it('says so when the records didn’t arrive, and can be tried again', play(() => {
      open();
      page.answer('GET', '/admin/users', people()).field('Select Priya Nair').click();
      page.settle().press('Download JSON').refuse('POST', '/admin/users/export');
      expect(toast()).toBe('The download didn’t start. Please try again.');
      expect(page.control('Download JSON').disabled).toBeFalse();
    }));

    const files = [
      { button: 'Download JSON', file: 'users.json', record: '"name": "Priya"' },
      { button: 'Download XML', file: 'users.xml', record: '<name>Priya</name>' }
    ];
    files.forEach(({ button, file, record }) => describe(`with “${button}”`, () => {
      let request: TestRequest;

      beforeEach(play(() => {
        open();
        page.answer('GET', '/admin/users', people());
        page.field('Select Priya Nair').click();
        page.settle().press(button);
        request = sent('POST', '/admin/users/export');
      }));

      it('saves the records of the people who are selected', async () => {
        expect(request.request.body).toEqual({ ids: [2] });
        request.flush([{ id: 2, name: 'Priya' }]);
        // The code for XML really loads here, so the file takes a moment
        await started;
        expect(name).toBe(file);
        expect(await new Response(saved).text()).toContain(record);
      });
    }));
  });
});
