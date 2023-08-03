'use strict';
'require view';
'require form';
'require uci';
'require fs';

return view.extend({
	load: function () {
		let spool = '/var/spool/emailrelay/';
		return L.resolveDefault(fs.list(spool), []).then(function (entries) {
			var tasks = [
				uci.load('emailrelay'),
				fs.lines('/etc/emailrelay.auth'),
			];
			return Promise.all(tasks);
		});
	},

	render: function (data) {
		console.log(data);
		var authFile = data[1];
		var mailboxes = _parseAuthFile(authFile);

		var m, s, o;

		m = new form.Map('emailrelay', 'E-MailRelay',
			_('E-MailRelay Server Configuration.'));

		s = m.section(form.GridSection, 'emailrelay', _('Instance config'));
		s.anonymous = false;
		s.addremove = true;
		s.nodescriptions = true;


		o = s.tab('smtp_server', _('SMTP Server'));
		o = s.tab('smtp_client', _('SMTP Client'));
		o = s.tab('pop_server', _('POP3'));
		o = s.tab('advanced', _('Advanced Settings'));

		o = s.taboption('smtp_server', form.Flag, 'enabled', _('Enabled'));
		o.rmempty = false;

		o = s.taboption('smtp_server', form.ListValue, 'mode', _('Mode'),
			_('Mode: --as-server or --as-proxy. The cmdline means append extra_cmdline'));
		o.value('server', _('Server: receive email'));
		o.value('proxy', _('Proxy: receive email, store and forward'));
		o.value('cmdline', _('Command line (deprecated)'));
		o.default = 'server';
		o.rmempty = false;

		o = s.taboption('smtp_server', form.Value, 'port', _('Port'),
			_('SMTP Port to listen incoming emails'));
		o.datatype = 'port';
		o.default = 25;

		o = s.taboption('smtp_server', form.Flag, 'remote_clients', _('Allow remote clients'),
			_('By default only local connections allowed. Check your firewall to avoid spam. See --remote-clients'));
		o.modalonly = true;
		o.default = '0';

		o = s.taboption('smtp_server', form.Flag, 'anonymous', _('Anonymous'),
			_('Disables the server\'s SMTP VRFY command'));
		o.modalonly = true;
		o.default = '0';

		o = s.taboption('smtp_server', form.Value, 'domain', _('Domain'),
			_('Specifies the network name that is used in SMTP EHLO. The default is derived from a DNS lookup of the local hostname'));
		o.datatype = 'hostname';
		o.optional = true;
		o.rmempty = false;

		o = s.taboption('smtp_server', form.Value, 'server_auth', _('Auth file'),
			_('Server/proxy authorization file. See --server-auth'));
		o.datatype = 'file';
		o.default = '/etc/emailrelay.auth';
		o.optional = true;
		o.rmempty = true;
		o.modalonly = true;

		o = s.taboption('smtp_server', form.Value, 'dnsbl', _('DNSBL'),
			_('Comma separated config of DNS Block List. Starts with the transport DNS server:port, a timeout, threshold and servers.\n' +
				'See --dnsbl and Connection blocking in reference'));
		o.datatype = 'string';
		o.optional = true;
		o.rmempty = true;
		o.modalonly = true;
		o.placeholder = '127.0.0.1:53,500,1,dbl.spamhaus.org,bl.0spam.org';

		o = s.taboption('smtp_server', form.Flag, 'server_tls', _('Use TLS for server/proxy'),
			_('Use TLS encryption for SMTP'));
		o.default = '0';
		o.optional = true;
		o.rmempty = true;
		o.modalonly = true;

		o = s.taboption('smtp_server', form.Value, 'server_tls_key', _('TLS private key'),
			_('Path to TLS private key. E.g. /etc/ssl/acme/example.com.key'));
		o.datatype = 'file';
		o.optional = true;
		o.rmempty = true;
		o.modalonly = true;
		o.depends('server_tls', '1');

		o = s.taboption('smtp_server', form.Value, 'server_tls_certificate', _('TLS certificate'),
			_('Path to TLS cert. E.g. /etc/ssl/acme/example.com.fullchain.crt'));
		o.datatype = 'file';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('server_tls', '1');

		o = s.taboption('smtp_server', form.Value, 'server_tls_verify', _('CA certificate'),
			_('Enables verification of remote SMTP and POP clients\' certificates against any of the trusted ' +
				'CA certificates in the specified file or directory. In many use cases this should be a file containing ' +
				'just your self-signed root certificate. ' +
				'The <code>&lt;default&gt;</code> means <code>/etc/ssl/certs/ca-certificates.crt</code>')
		);
		o.datatype = 'or(file, directory)';
		o.default = '<default>';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('server_tls', '1');


		o = s.taboption('smtp_client', form.Value, 'smarthost', _('Smarthost'),
			_('The SMTP to forward emails. The option for --as-proxy host:port'));
		o.datatype = 'host';
		o.optional = false;
		o.rmempty = false;
		o.depends('mode', 'proxy');

		o = s.taboption('smtp_client', form.Value, 'client_auth', _('Client authorization file'),
			_('For proxy mode. See --client-auth'));
		o.datatype = 'file';
		o.default = '/etc/emailrelay.auth';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('mode', 'proxy');

		o = s.taboption('smtp_client', form.Flag, 'client_tls', _('Enable TLS for clients'),
			_('Use TLS encryption for SMTP proxy client'));
		o.default = '0';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('mode', 'proxy');

		o = s.taboption('smtp_client', form.Value, 'client_tls_key', _('TLS private key'),
			_('Path to TLS private key PEM file'));
		o.datatype = 'file';
		o.optional = true;
		o.rmempty = true;
		o.modalonly = true;
		o.depends('client_tls', '1');

		o = s.taboption('smtp_client', form.Value, 'client_tls_certificate', _('TLS certificate'),
			_('Path to TLS cert PEM file'));
		o.datatype = 'file';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('client_tls', '1');

		o = s.taboption('smtp_client', form.Value, 'client_tls_verify', _('CA certificate'),
			_('Verify the remote SMTP server\'s certificate against any of the trusted CA certificates ' +
				'in the specified file or directory. ' +
				'The <code>&lt;default&gt;</code> means <code>/etc/ssl/certs/ca-certificates.crt</code>')
		);
		o.optional = true;
		o.datatype = 'or(file, directory)';
		o.default = '<default>';
		o.rmempty = false;
		o.modalonly = true;
		o.depends('client_tls', '1');


		o = s.taboption('pop_server', form.Flag, 'pop', _('Enable POP3'),
			_('The POP3 used to fetch a mail'));
		o.default = '0';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('mode', 'server');

		o = s.taboption('pop_server', form.Value, 'pop_auth', _('POP Auth file'),
			_('A file containing POP accounts and their credentials. See --pop-auth'));
		o.datatype = 'file';
		o.default = '/etc/emailrelay.auth';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('pop', '1');

		o = s.taboption('pop_server', form.Flag, 'pop_by_name', _('POP by name'),
			_('Modifies the spool directory used by the POP server to be a sub-directory with the same name as the POP authentication user-id'));
		o.default = '0';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;
		o.depends('pop', '1');


		o = s.taboption('advanced', form.Value, 'spool_dir', _('Mail storage directory'),
			_('Specifies the directory used for holding mail messages that have been received but not yet forwarded. See --spool-dir'));
		o.datatype = 'directory';
		o.default = '/var/spool/emailrelay';
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;

		o = s.taboption('advanced', form.Value, 'address_verifier', _('Address verifier'),
			_('Runs the specified external program to verify a message recipient\'s e-mail address. See --address-verifier'));
		// o.default = "allow:/etc/emailrelay.auth";
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;

		o = s.taboption('advanced', form.Value, 'filter', _('Filter'),
			_('Runs the specified external filter program whenever a mail message is stored.'));
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;

		o = s.taboption('advanced', form.Value, 'extra_cmdline', _('Extra command line options'),
			_('Specify all arguments that should be passed to EmailRelay. ' +
				'See <a href=\'http://emailrelay.sourceforge.net/#reference_md_Reference\'>command line reference</a>'));
		o.optional = true;
		o.rmempty = false;
		o.modalonly = true;

		s = m.section(form.GridSection, '_mailboxes');

		s.render = L.bind(_renderMailboxes, this, mailboxes);

		s = m.section(form.GridSection, 'mailbox', _('Mailboxes'));
		s.anonymous = true;
		s.addremove = true;
		s.nodescriptions = false;

		o = s.tab('mailbox', _('Credentials'));

		o = s.taboption('mailbox', form.Value, 'login', _('Login'));
		o.optional = false;
		o.rmempty = false;

		o = s.taboption('mailbox', form.Value, 'pass', _('Password'));
		o.optional = false;
		o.rmempty = false;
		o.modalonly = true;
		o.password = true;

		return m.render();
	},
});


function _renderMailboxes(mailboxes) {
	var table = E('table', {'class': 'table cbi-section-table', 'id': 'mailboxes'}, [
		E('tr', {'class': 'tr table-titles'}, [
			E('th', {'class': 'th'}, _('loginType')),
			E('th', {'class': 'th'}, _('server')),
			E('th', {'class': 'th'}, _('user Name')),
		])
	]);

	var rows = Object.values(mailboxes);
	cbi_update_table(table, rows, E('em', _('No any mail')));

	return E('div', {'class': 'cbi-section cbi-tblsection'}, [
		E('h3', _('Mailbox')),
		E('div', {'class': 'cbi-section-descr'},
			_('Mailboxes')
		),
		table
	]);
}


/**
 * @param {string[]} authFileLines
 * @returns {{}}
 * @private
 */
function _parseAuthFile(authFileLines) {
	var mailboxes = {};
	for (var i = 0; i < authFileLines.length; i++) {
		var authLine = authFileLines[i];
		// remove comment
		var commentPos = authLine.indexOf('#');
		if (commentPos >= 0) {
			authLine = authLine.substring(0, commentPos);
		}
		// NONE server 192.168.1.* keyword
		// LOGIN server user1 secret
		var authLineParts = authLine.split(' ');
		if (authLineParts < 4) {
			continue;
		}
		var loginType = authLineParts[0];
		var server = authLineParts[1];
		var user = authLineParts[2];
		var secret = authLineParts[3];
		var mailbox = [
			loginType,
			server,
			user,
			secret
		];
		mailboxes[user] = mailbox;
	}
	return mailboxes;
}
