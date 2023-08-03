'use strict';
'require view';
'require form';
'require uci';
'require fs';

return view.extend({
	handleSaveApply: null,
	handleSave: null,
	handleReset: null,
	load: function () {
		let spool = "/var/spool/emailrelay/";
		return L.resolveDefault(fs.list(spool), []).then(function (entries) {
			var tasks = [
				uci.load('emailrelay'),
			];
			// read mail
			for (var i = 0; i < entries.length; i++) {
				if (entries[i].type === "file") {
					tasks.push(Promise.resolve(entries[i].name))
					tasks.push(fs.lines(spool + entries[i].name));
				}
			}
			return Promise.all(tasks);
		});
	},

	render: function(data) {
		console.log(data);
		var mailboxFiles = _splitMailboxFiles(data.splice(1));


		var table = E('table', {'class': 'table cbi-section-table', 'id': 'mailbox'}, [
			E('tr', {'class': 'tr table-titles'}, [
				E('th', {'class': 'th'}, _('Name')),
				E('th', {'class': 'th'}, _('Subject')),
			])
		]);

		var rows = Object.entries(mailboxFiles);
		cbi_update_table(table, rows, E('em', _("No any mail")));

		return E('div', {'class': 'cbi-section cbi-tblsection'}, [
			E('h3', _('Mailbox')),
			E('div', {'class': 'cbi-section-descr'},
				_("Your mail")
			),
			table
		]);
	},
});

function _splitMailboxFiles(mailboxFiles) {
	var sshKeys = {}
	for (var i = 0; i < mailboxFiles.length; i++) {
		var mailFileName = mailboxFiles[i];
		i++;
		var mailFileContent = mailboxFiles[i];
		sshKeys[mailFileName] = mailFileContent;
	}
	return sshKeys;
}
